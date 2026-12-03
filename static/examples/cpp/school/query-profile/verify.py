"""Run the actual native query fixture and require the complete declared case catalog.

Usage: python verify.py NATIVE_BINARY NEW_OUTPUT_DIRECTORY
The independent SQL expressions are fixture oracles, not implementation code.
"""
import hashlib
import json
import os
import re
import signal
import sqlite3
import subprocess
import sys
from pathlib import Path
from check_database import snapshot

binary, output = map(lambda p: Path(p).resolve(), sys.argv[1:])
output.mkdir()
inputs = Path(__file__).resolve().parent
fixture = json.loads((inputs / 'fixture.json').read_text())
catalog = json.loads((inputs / 'catalog.json').read_text())
database = output / 'query-profile.sqlite'
records = []
phases = []
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def command(name, args, environment=None):
    with (output / (name+'.stdout')).open('xb') as stdout, (output / (name+'.stderr')).open('xb') as stderr:
        child = subprocess.Popen(list(map(str, args)), env={**os.environ, **(environment or {})},
                                 stdout=stdout, stderr=stderr, start_new_session=True)
        try:
            code = child.wait(timeout=120)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGTERM)
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(child.pid, signal.SIGKILL)
                child.wait()
            code = 124
    record = dict(name=name, args=list(map(str, args)), exitCode=code,
                  stdoutSha256=digest(output/(name+'.stdout')), stderrSha256=digest(output/(name+'.stderr')))
    records.append(record)
    (output/'commands.json').write_text(json.dumps(records, indent=2)+'\n')
    return code, (output/(name+'.stdout')).read_text(), (output/(name+'.stderr')).read_text()


def sql_rows(text):
    return [value for line in text.splitlines() if line.startswith('{')
            for value in [json.loads(line)] if value.get('category') == 'SQL']


def check_scope(text):
    for row in sql_rows(text):
        if re.search(r'\bFROM school_data\b', row.get('sql', '')):
            where = row['sql'].split('WHERE', 1)[-1]
            require('platform = 1' in where and 'active = TRUE' in where, 'trusted SQL scope missing')
            require(row.get('comment') and row.get('purpose'), 'actual query intent missing')
        require(not re.search(r'\b(?:INSERT INTO|UPDATE|DELETE FROM) (?:school|school_type|platform)_data\b',
                              row.get('sql', '')), 'read phase performed business mutation')


code, _, _ = command('seed', [binary, 'seed', database],
                      {'TEAQL_LOG_ENDPOINT':'stdout', 'TEAQL_LOG_FORMAT':'json'})
require(code == 0, 'native seed failed')
baseline = snapshot(database, fixture)
base_hash = digest(database)
(output/'baseline.json').write_text(json.dumps(baseline, indent=2)+'\n')
for phase in ['same', 'configured', 'typed', 'dynamic', 'normalized']:
    code, text, stderr = command(phase, [binary, phase, database],
                                 {'TEAQL_LOG_ENDPOINT':'stdout', 'TEAQL_LOG_FORMAT':'json'})
    row = dict(phase=phase, status='FAIL', errors=[])
    phases.append(row)
    try:
        require(code == 0, 'native phase failed')
        require(text.count('QUERY_PROFILE_TRUSTED_CONTEXT actor=query-profile-reader root=1') == 1,
                'actual native Context not observed')
        require('QUERY_PROFILE_OK phase='+phase in text, 'phase completion missing')
        first = text.find('QUERY_PROFILE_TRUSTED_CONTEXT ')
        check_scope(text[first:])
        if phase in ['same','configured']:
            queries = [r for r in sql_rows(text[first:]) if 'SOUNDEX(' in r.get('sql','')]
            require(len(queries)==2 and [r['result_count'] for r in queries]==[2,0], 'real phonetic SQL missing')
        else:
            required = catalog['labels'][phase]
            observed = re.findall(r'^QUERY_PROFILE_BEGIN (.+)$', text, re.M)
            require(observed == required, 'complete case catalog mismatch: '+str(observed))
            sections = re.split(r'^QUERY_PROFILE_BEGIN (.+)\n', text, flags=re.M)
            for label, segment in zip(sections[1::2], sections[2::2]):
                if label in catalog['independentSql']:
                    spec = catalog['independentSql'][label]
                    with sqlite3.connect(database.resolve().as_uri()+'?mode=ro', uri=True) as db:
                        expected = [r[0] for r in db.execute(
                            'SELECT id FROM school_data WHERE version>0 AND platform=1 AND active=1 AND ('+
                            spec['where']+') ORDER BY '+spec['order']+' LIMIT ? OFFSET ?',
                            [*spec['params'],spec['limit'],spec['offset']])]
                    found = re.findall(r'^QUERY_PROFILE_RESULT '+re.escape(label)+r' ids=(\[[^\n]*\])$',segment,re.M)
                    require(len(found)==1 and json.loads(found[0])==expected, 'independent SQL result: '+label)
                    require(sql_rows(segment), 'no actual provider SQL: '+label)
                    if label.startswith('endpoint-approved-'):
                        school_sql = [r['sql'] for r in sql_rows(segment) if 'FROM school_data' in r.get('sql','')]
                        require(school_sql and all(re.search(r'LIMIT [12](?:\s|$)', sql) for sql in school_sql),
                                'endpoint execution exceeds its size-2 budget')
                elif label in catalog['extraResults']:
                    require('QUERY_PROFILE_RESULT '+label+' '+catalog['extraResults'][label] in segment,
                            'complete result missing: '+label)
                else:
                    require('QUERY_PROFILE_REJECTED '+label+' code=' in segment, 'rejection missing: '+label)
                    require(not sql_rows(segment), 'rejection after SQL: '+label)
            if phase=='typed':
                e_section=text.split('QUERY_PROFILE_E_BEGIN\n',1)[1].split('QUERY_PROFILE_E_END\n',1)[0]
                require(not sql_rows(e_section) and 'TeaQLNotLoadedError: access_path=address' in e_section,
                        'E availability or typed diagnostic proof missing')
                require('QUERY_PROFILE_RESULT conditional-forward-detail' in text, 'R04 semantic case did not execute')
            if phase=='normalized':
                require(not sql_rows(text.split('QUERY_PROFILE_BEGIN ',1)[1]), 'normalizer unexpectedly executed SQL')
                warning=json.loads(stderr.strip())
                require(warning==dict(clause='FILTER',code='DYNAMIC_SEARCH_UNKNOWN_FIELD',entity='School',fieldPath='<omitted>'),
                        'default warning privacy projection')
        for canary in ['QRY_FIELD_CANARY_19','QRY_VALUE_CANARY_29','QRY_INPUT_CANARY_73','VALUE_CANARY']:
            require(canary not in text+stderr, 'test input or warning path leaked into default output')
        for optimized in [False,True]:
            check_code, checked, _ = command(phase+'-sql-'+str(optimized),
                [sys.executable,*(['-O'] if optimized else []),inputs/'check_database.py',database,inputs/'fixture.json'])
            require(check_code==0 and json.loads(checked)==baseline, 'all-column independent SQL snapshot')
        require(digest(database)==base_hash, 'native read changed DB bytes')
        row['status']='PASS'
    except Exception as error:
        row['errors'].append(str(error))
    (output/'progress.json').write_text(json.dumps(phases,indent=2)+'\n')
    print(phase,row['status'],row['errors'],flush=True)
# The core warning sink remains stderr JSON even when the RuntimeLogger uses human output.
code, human, stderr = command('normalized-human',[binary,'normalized',database],
                              {'TEAQL_LOG_ENDPOINT':'stdout','TEAQL_LOG_FORMAT':'human'})
require(code==0 and json.loads(stderr.strip())['fieldPath']=='<omitted>' and
        'QUERY_PROFILE_RESULT normalized-default-log-privacy returnedPath=true' in human,
        'human/runtime vs core stderr warning distinction')
controls, _, _ = command('checker-controls',[sys.executable,inputs/'test_checker.py',database,inputs/'fixture.json',output/'controls'])
require(controls==0,'strict SQL controls failed')
report=dict(status='PASS' if all(r['status']=='PASS' for r in phases) else 'FAIL',phases=phases,
    declaredCases={k:len(v) for k,v in catalog['labels'].items()},commands=records,
    binarySha256=digest(binary),sourceSha256=digest(inputs/'main.cpp'),baselineSha256=base_hash,
    runtimeSelection=json.loads((binary.parents[1]/'runtime_selection.json').read_text()),
    verifierSha256=digest(Path(__file__)),catalogSha256=digest(inputs/'catalog.json'),
    limits=['School string/integer/date/required-Boolean subset; not complete all-type query conformance',
            'Normalized core envelope is distinct from generated filterWithJson; no generated binding parity claim'])
(output/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
print('QUERY_PROFILE_NATIVE',report['status'])
raise SystemExit(0 if report['status']=='PASS' else 1)
