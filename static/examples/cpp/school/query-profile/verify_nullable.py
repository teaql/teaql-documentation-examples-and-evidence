"""Run real nullable query edits and separate-process reads against public SQLite.

Usage: python verify_nullable.py SCALAR_SEED_BINARY NULLABLE_BINARY NEW_OUTPUT_DIR
Uses the original complete-scalar fixture and strict initial storage oracle.
"""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import shutil
import signal
import sqlite3
import subprocess
import sys
from check_nullable import require, snapshot

seed, binary, output = [Path(p).resolve() for p in sys.argv[1:]]
output.mkdir()
inputs = Path(__file__).resolve().parent
types = inputs.parents[1]/'types'
fixture = types/'fixture.json'
spec = importlib.util.spec_from_file_location('scalar_storage', types/'check_database.py')
oracle = importlib.util.module_from_spec(spec)
spec.loader.exec_module(oracle)
database = output/'nullable.sqlite'
digest = lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
records = []


def command(name, args):
    with (output/(name+'.stdout')).open('xb') as stdout, (output/(name+'.stderr')).open('xb') as stderr:
        child = subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True,
            env={**os.environ,'TEAQL_LOG_ENDPOINT':'stdout','TEAQL_LOG_FORMAT':'json'})
        try:
            code = child.wait(timeout=120)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid,signal.SIGTERM)
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(child.pid,signal.SIGKILL)
                child.wait()
            code = 124
    records.append(dict(name=name,args=list(map(str,args)),exitCode=code,
        stdoutSha256=digest(output/(name+'.stdout')),stderrSha256=digest(output/(name+'.stderr'))))
    (output/'commands.json').write_text(json.dumps(records,indent=2)+'\n')
    require(code==0,'Command failed: '+name)
    return (output/(name+'.stdout')).read_text()


command('seed',[seed,'scalars-seed',fixture,database])
baseline = oracle.inspect(database,fixture)
baseline_path = output/'baseline.json'
baseline_path.write_text(json.dumps(baseline,indent=2)+'\n')
checks=[]
for phase,state in [('observe','initial'),('to-null','null'),('read-null','null'),
                    ('to-known','known'),('read-known','known')]:
    before = digest(database)
    text = command(phase,[binary,phase,database])
    labels = ['boolean-true','boolean-false','boolean-unknown','boolean-known','string-unknown','string-known',
              'loaded-null-vs-not-loaded']
    observed = [line.removeprefix('NULLABLE_QUERY_BEGIN ') for line in text.splitlines()
                if line.startswith('NULLABLE_QUERY_BEGIN ')]
    require(observed==labels,'Complete nullable query catalog')
    require('NULLABLE_QUERY_OK phase='+phase in text,'Native phase completion')
    snapshot(database,baseline,state)
    for optimized in [False,True]:
        command(phase+'-sql-'+str(optimized),[sys.executable,*(['-O'] if optimized else []),
                inputs/'check_nullable.py',database,baseline_path,state])
    if phase in ['observe','read-null','read-known']:
        require(before==digest(database),'Read-only phase changed DB bytes')
    checks.append(dict(phase=phase,state=state,beforeSha256=before,afterSha256=digest(database),status='PASS'))
# A corrupted success result must fail independently in normal and optimized Python.
controls=output/'controls'
controls.mkdir()
mutations=[('boolean','UPDATE scalar_type_probe_data SET optional_boolean=0'),
 ('string','UPDATE scalar_type_probe_data SET optional_string=NULL'),
 ('version','UPDATE scalar_type_probe_data SET version=2'),
 ('root','UPDATE scalar_type_probe_data SET type_platform=2'),
 ('required','UPDATE scalar_type_probe_data SET required_string=\'corrupted\''),
 ('unrelated','UPDATE type_platform_data SET name=\'corrupted\''),
 ('id-floor','UPDATE teaql_id_space SET current_level=99'),
 ('missing-row','DELETE FROM scalar_type_probe_data')]
rejected=0
control_records=[]
for name,sql in mutations:
    damaged=controls/(name+'.sqlite')
    shutil.copyfile(database,damaged)
    with sqlite3.connect(damaged) as db:
        db.execute(sql)
    for optimized in [False,True]:
        args=[sys.executable,*(['-O'] if optimized else []),inputs/'check_nullable.py',damaged,baseline_path,'known']
        result=subprocess.run(list(map(str,args)),capture_output=True,text=True,timeout=20)
        (controls/(name+('-O' if optimized else '')+'.stderr')).write_text(result.stderr)
        require(result.returncode!=0,'Corruption accepted: '+name)
        control_records.append(dict(name=name,optimized=optimized,exitCode=result.returncode,
            stderrSha256=digest(controls/(name+('-O' if optimized else '')+'.stderr'))))
        rejected+=1
receipt=dict(status='PASS',phases=checks,commands=records,negativeSqlControls=rejected,controlRecords=control_records,
    binarySha256=digest(binary),seedBinarySha256=digest(seed),sourceSha256=digest(inputs/'nullable.cpp'),
    fixtureSha256=digest(fixture),runtimeSelection=json.loads((binary.parents[1]/'runtime_selection.json').read_text()),
    verifierSha256=digest(Path(__file__)),checkerSha256=digest(inputs/'check_nullable.py'),
    limits=['Nullable query slice uses the complete scalar model; not a renewed full inheritance qualification',
            'Controlled audited fixture edits do not qualify public-package mutation authorization'])
(output/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print('NULLABLE_QUERY_NATIVE PASS phases=5 negativeSqlControls='+str(rejected))
