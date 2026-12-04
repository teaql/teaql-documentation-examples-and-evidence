"""Run the three real processes and an independent normal/-O all-column oracle."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import signal
import sqlite3
import subprocess
import sys
from check_database import decimal_valid

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--binary', type=Path, required=True)
parser.add_argument('--database', type=Path, required=True)
parser.add_argument('--baseline', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=False)
here = Path(__file__).resolve().parent
records, phases = [], []


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def run(name, command, expected=0):
    stdout_path, stderr_path = [args.output/(name+'.'+stream) for stream in ['stdout', 'stderr']]
    stdout_path.parent.mkdir(parents=True, exist_ok=True)
    with stdout_path.open('xb') as stdout, stderr_path.open('xb') as stderr:
        child = subprocess.Popen(list(map(str, command)), stdout=stdout, stderr=stderr, start_new_session=True)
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
    records.append(dict(name=name, args=list(map(str, command)), exitCode=code, stdoutSha256=sha(stdout_path), stderrSha256=sha(stderr_path)))
    (args.output/'commands.json').write_text(json.dumps(records, indent=2)+'\n')
    accepted = code == 0 if expected == 0 else code not in (0, 124)
    if not accepted:
        raise RuntimeError('Unexpected exit for '+name+': '+str(code))


for phase in ['prepare', 'save', 'read']:
    before = sha(args.database)
    run(phase, [args.binary.resolve(), phase, args.database.resolve()])
    after = sha(args.database)
    if phase == 'read' and before != after:
        raise RuntimeError('New-process configured-only read changed database bytes')
    snapshots = []
    for optimize in [False, True]:
        name = phase+'-sql-'+str(optimize)
        run(name, [sys.executable, *(['-O'] if optimize else []), here/'check_database.py', phase, args.database, args.baseline])
        snapshots.append(json.loads((args.output/(name+'.stdout')).read_text()))
    if snapshots[0] != snapshots[1]:
        raise RuntimeError('Optimized Python changed the acceptance oracle')
    shutil.copyfile(args.database, args.output/(phase+'.sqlite'))
    phases.append(dict(phase=phase, status='PASS', beforeSha256=before, afterSha256=after))

controls = [
    ('note', "UPDATE school_data SET inspection_note='wrong' WHERE id=1"),
    ('version', 'UPDATE school_data SET version=4 WHERE id=1'),
    ('old-address', "UPDATE school_data SET address='Lost pre-regeneration edit' WHERE id=1"),
    ('other-school', "UPDATE school_data SET inspection_note='Unauthorized other row' WHERE id=2"),
    ('root', "UPDATE platform_data SET name='Wrong root'"),
    ('constant', "UPDATE school_type_data SET name='Wrong type' WHERE id=1001"),
    ('floor', "UPDATE teaql_id_space SET current_level=6 WHERE type_name='school'"),
    ('missing-row', 'DELETE FROM school_data WHERE id=5'),
    ('old-created-time', 'UPDATE school_data SET create_time=create_time+1 WHERE id=1'),
]
for label, sql in controls:
    damaged = args.output/('controls/'+label+'.sqlite')
    damaged.parent.mkdir(exist_ok=True)
    shutil.copyfile(args.database, damaged)
    with sqlite3.connect(damaged) as db:
        db.create_function('teaql_decimal_valid', 1, decimal_valid, deterministic=True)
        db.executescript(sql)
    for optimize in [False, True]:
        run('controls/'+label+'-'+str(optimize), [sys.executable, *(['-O'] if optimize else []), here/'check_database.py', 'read', damaged, args.baseline], expected=1)

receipt = dict(status='PASS', phases=phases, commands=records, negativeSqlControls=len(controls)*2,
               binarySha256=sha(args.binary), baselineSha256=sha(args.baseline),
               sourceSha256=sha(here/'main.cpp'), checkerSha256=sha(here/'check_database.py'), verifierSha256=sha(Path(__file__)),
               pythonVersion=sys.version.split()[0], oracleSqliteVersion=sqlite3.sqlite_version)
(args.output/'receipt.json').write_text(json.dumps(receipt, indent=2)+'\n')
print('MODEL_REGENERATION_PASS 3 native processes, 6 SQL checks, '+str(len(controls)*2)+' rejected SQL controls')
