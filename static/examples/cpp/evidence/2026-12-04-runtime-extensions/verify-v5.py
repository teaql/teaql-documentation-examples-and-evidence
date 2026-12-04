"""Run the complete original-School extension application and all-column checks.

Usage: python verify.py NATIVE_BINARY NEW_OUTPUT_DIRECTORY
Package/toolchain identity is separately checked by the consumer setup.
"""
import copy
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import signal
import sqlite3
import subprocess
import sys
from check_database import snapshot,require,decimal_valid

binary,output=[Path(p).resolve() for p in sys.argv[1:]]
output.mkdir()
inputs=Path(__file__).resolve().parent
database=output/'extensions.sqlite'
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
records=[]


def command(name,args,expect_success=True):
    with (output/(name+'.stdout')).open('xb') as stdout,(output/(name+'.stderr')).open('xb') as stderr:
        child=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True,
            env={**os.environ,'TEAQL_LOG_FORMAT':'json','TEAQL_LOG_ENDPOINT':'stdout'})
        try:
            code=child.wait(timeout=120)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid,signal.SIGTERM)
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(child.pid,signal.SIGKILL)
                child.wait()
            code=124
    records.append(dict(name=name,args=list(map(str,args)),exitCode=code,
        stdoutSha256=h(output/(name+'.stdout')),stderrSha256=h(output/(name+'.stderr'))))
    (output/'commands.json').write_text(json.dumps(records,indent=2)+'\n')
    require((code==0)==expect_success,'Unexpected command result: '+name)
    return (output/(name+'.stdout')).read_text()


def sql_rows(text):
    return [json.loads(line) for line in text.splitlines() if line.startswith('{') and json.loads(line).get('category')=='SQL']


def business_writes(text):
    return [r for r in sql_rows(text) if re.search(r'\b(?:INSERT INTO|UPDATE|DELETE FROM) (?:school|school_type)_data\b',r.get('sql',''))]


phases=['seed','restart','read','policy','read-policy','reconfigure','read-final','reconcile','read-reconciled']
results=[]
previous=None
for phase in phases:
    before=h(database) if database.exists() else None
    text=command(phase,[binary,phase,database])
    require('RUNTIME_EXTENSION_OK '+phase in text,'Native completion missing')
    require('EXTENSION_PRIVATE_PROVIDER_CANARY' not in text+(output/(phase+'.stderr')).read_text(),'Private provider payload leaked')
    require(text.count('RUNTIME_EXTENSION_BEGIN standalone-registries')==1,'Independent registry path missing')
    require('metadata fallback means an empty repository registry is not a permission deny-list' in text,'Repository/auth distinction missing')
    require('registered copied executor observes successful native Q' in text and
            'metadata callback exception is isolated from the successful query' in text,'Executor observation controls missing')
    require(text.count('custom refusal, range guard and native zero-ID rejection preserve typed failure')==3,'ID negative controls incomplete')
    if phase=='restart':
        sections=text.split('RUNTIME_EXTENSION_BEGIN resolver-rejection\n')[1:]
        require(len(sections)==3,'Resolver negative controls incomplete')
        for section in sections:
            section=section.split('RUNTIME_EXTENSION_BEGIN ',1)[0]
            require('resolver rejection retains one safe declaring-field finding' in section,'Safe finding missing')
            require(not business_writes(section),'Rejected resolver changed business data')
    if phase=='policy':
        denied=text.split('RUNTIME_EXTENSION_BEGIN plan-denial\n',1)[1].split('RUNTIME_EXTENSION_BEGIN plan-retry\n',1)[0]
        require(not business_writes(denied),'Denied whole plan reached a business write')
        accepted=text.split('RUNTIME_EXTENSION_BEGIN plan-retry\n',1)[1].split('RUNTIME_EXTENSION_BEGIN executor-observation\n',1)[0]
        writes=business_writes(accepted)
        require(len(writes)==2 and any('UPDATE school_data' in r['sql'] for r in writes) and
                any('UPDATE school_type_data' in r['sql'] for r in writes),'Accepted retry did not persist both planned entities')
        require(text.count('policy sees the complete composed two-entity plan')==2,'Policy must review denied plan and retry')
    observed=snapshot(database,phase)
    for optimized in [False,True]:
        checked=command(phase+'-sql-'+str(optimized),[sys.executable,*(['-O'] if optimized else []),inputs/'check_database.py',database,phase])
        require(json.loads(checked)==observed,'Normal/optimized SQL checker differs')
    tables=observed['tables']
    if previous is not None:
        expected=copy.deepcopy(previous)
        if phase=='restart':
            expected['school_data'].append(tables['school_data'][1])
            expected['teaql_id_space'][1]['current_level']=9005
        elif phase=='policy':
            old=expected['school_data'][0]
            require(tables['school_data'][0]['update_time']>=old['update_time'],'Update clock regressed')
            old.update(student_capacity=850,address='Prepared Extension Road, Springfield',version=3,
                update_time=tables['school_data'][0]['update_time'])
            expected['school_type_data'][0].update(name='Reviewed Primary',version=2)
        elif phase=='reconcile':
            expected['school_type_data'][0].update(name='Primary',version=3)
        elif phase=='reconfigure':
            expected['school_data'].append(tables['school_data'][2])
            expected['teaql_id_space'][1]['current_level']=9006
        require(expected==tables,'Unexpected all-column state delta: '+phase)
    if phase in ['read','read-policy','read-final','read-reconciled']:
        require(before==h(database),'Read-only process changed DB bytes')
    previous=tables
    results.append(dict(phase=phase,status='PASS',beforeSha256=before,afterSha256=h(database)))
    (output/'progress.json').write_text(json.dumps(results,indent=2)+'\n')
    print(phase,'PASS',flush=True)
controls={
 'school-name':"UPDATE school_data SET name='Corrupted' WHERE id=9001",
 'school-address':"UPDATE school_data SET address='Corrupted' WHERE id=9001",
 'school-capacity':'UPDATE school_data SET student_capacity=851 WHERE id=9001',
 'school-active':'UPDATE school_data SET active=0 WHERE id=9001',
 'school-version':'UPDATE school_data SET version=2 WHERE id=9001',
 'school-root':'UPDATE school_data SET platform=2 WHERE id=9001',
 'school-type':'UPDATE school_data SET school_type=1002 WHERE id=9001',
 'school-date':"UPDATE school_data SET established_date='2020-01-02' WHERE id=9001",
 'school-create':'UPDATE school_data SET create_time=0 WHERE id=9001',
 'school-update':'UPDATE school_data SET update_time=0 WHERE id=9001',
 'root-url':"UPDATE platform_data SET base_url='https://changed.example.com'",
 'constant-name':"UPDATE school_type_data SET name='Corrupted' WHERE id=1001",
 'constant-version':'UPDATE school_type_data SET version=1 WHERE id=1001',
 'constant-decimal':"UPDATE school_type_data SET display_order='9' WHERE id=1001",
 'floor':"UPDATE teaql_id_space SET current_level=9007 WHERE type_name='school'",
 'missing-school':'DELETE FROM school_data WHERE id=9002',
}
control_dir=output/'controls'
control_dir.mkdir()
for name,sql in controls.items():
    damaged=control_dir/(name+'.sqlite')
    shutil.copyfile(database,damaged)
    with sqlite3.connect(damaged) as db:
        db.create_function('teaql_decimal_valid',1,decimal_valid,deterministic=True)
        db.execute(sql)
    for optimized in [False,True]:
        command('controls/'+name+'-'+str(optimized),[sys.executable,*(['-O'] if optimized else []),inputs/'check_database.py',damaged,'read-reconciled'],expect_success=False)
selection=json.loads((binary.parents[1]/'runtime_selection.json').read_text())
require(selection['mode']=='release' and selection['runtime_version']=='0.2.0','Installed runtime identity differs')
receipt=dict(status='PASS',phases=results,negativeSqlControls=len(controls)*2,commands=records,
    binarySha256=h(binary),sourceSha256=h(inputs/'main.cpp'),verifierSha256=h(Path(__file__)),
    checkerSha256=h(inputs/'check_database.py'),runtimeSelection=selection,
    limits=['Single owner thread and sequential two-process provider delegation; not distributed uniqueness',
            'Application Checker calls the Context resolver explicitly on the unchanged School model',
            'Whole-plan review does not replace atomic row authorization or qualify approval management',
            'Metadata callback is trusted and may contain raw bindings; this example prints counts only'])
(output/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print('RUNTIME_EXTENSIONS_NATIVE PASS phases=9 negativeSqlControls='+str(len(controls)*2))
