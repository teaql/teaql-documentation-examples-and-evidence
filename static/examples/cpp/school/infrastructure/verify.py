"""Verify public-package School cache/lock boundaries and unchanged SQLite data."""
import argparse
from decimal import Decimal, InvalidOperation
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

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--binary', type=Path, required=True)
parser.add_argument('--seed-binary', type=Path, required=True)
parser.add_argument('--fixtures', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=False)
here = Path(__file__).resolve().parent
database = args.output/'infrastructure.sqlite'
records = []


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def run(name, command, expect_success=True):
    stdout_path = args.output/(name+'.stdout')
    stderr_path = args.output/(name+'.stderr')
    stdout_path.parent.mkdir(parents=True, exist_ok=True)
    with stdout_path.open('xb') as stdout, stderr_path.open('xb') as stderr:
        child = subprocess.Popen(list(map(str, command)), stdout=stdout, stderr=stderr,
                                 start_new_session=True,
                                 env={**os.environ, 'TEAQL_LOG_ENDPOINT':'stderr', 'TEAQL_LOG_FORMAT':'json'})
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
    records.append(dict(name=name, args=list(map(str, command)), exitCode=code,
                        stdoutSha256=sha(stdout_path), stderrSha256=sha(stderr_path)))
    (args.output/'commands.json').write_text(json.dumps(records, indent=2)+'\n')
    accepted = code == 0 if expect_success else code not in (0, 124)
    if not accepted:
        raise RuntimeError('Unexpected exit '+str(code)+' for '+name)


run('seed', [args.seed_binary.resolve(), 'seed', database.resolve()])
base_args = [here/'check_database.py', '--model', 'school', '--database', database,
             '--fixtures', args.fixtures]
for optimized in [False, True]:
    run('baseline-sql-'+str(optimized), [sys.executable, *(['-O'] if optimized else []), *base_args])
baseline = args.output/'baseline-sql-False.stdout'
before = sha(database)
phases = []
for phase in ['observe', 'restart']:
    run(phase, [args.binary.resolve(), database.resolve()])
    after = sha(database)
    if before != after:
        raise RuntimeError('Native infrastructure read changed database bytes')
    for optimized in [False, True]:
        run(phase+'-sql-'+str(optimized), [sys.executable, *(['-O'] if optimized else []), *base_args,
                                         '--compare', baseline])
    phases.append(dict(name=phase, beforeSha256=before, afterSha256=after, status='PASS'))
for optimized in [False, True]:
    run('original-corruption-'+str(optimized), [sys.executable, *(['-O'] if optimized else []),
        here/'test_checker.py', '--model', 'school', '--database', database, '--fixtures', args.fixtures])


def decimal_valid(value):
    if not isinstance(value, str) or not re.fullmatch(r'-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?', value):
        return 0
    try:
        number = Decimal(value)
        parts = number.as_tuple()
        coefficient = int(''.join(map(str, parts.digits)))
        return int(number.is_finite() and -28 <= parts.exponent <= 0 and coefficient <= 79228162514264337593543950335)
    except (InvalidOperation, ValueError):
        return 0


controls = [
    ('address', "UPDATE school_data SET address='Lost original address edit' WHERE id=1"),
    ('capacity', 'UPDATE school_data SET student_capacity=801 WHERE id=1'),
    ('version', 'UPDATE school_data SET version=3 WHERE id=1'),
    ('root-name', "UPDATE platform_data SET name='Wrong root'"),
    ('constant-name', "UPDATE school_type_data SET name='Wrong constant' WHERE id=1001"),
    ('floor', "UPDATE teaql_id_space SET current_level=6 WHERE type_name='school'"),
    ('created-time', 'UPDATE school_data SET create_time=create_time+1 WHERE id=1'),
    ('missing-school', 'DELETE FROM school_data WHERE id=5'),
    ('active', 'UPDATE school_data SET active=0 WHERE id=1'),
]
for name, sql in controls:
    damaged = args.output/('controls/'+name+'.sqlite')
    damaged.parent.mkdir(exist_ok=True)
    shutil.copyfile(database, damaged)
    with sqlite3.connect(damaged) as db:
        db.create_function('teaql_decimal_valid', 1, decimal_valid, deterministic=True)
        db.executescript(sql)
    for optimized in [False, True]:
        run('controls/'+name+'-'+str(optimized), [sys.executable, *(['-O'] if optimized else []),
            here/'check_database.py', '--model','school','--database',damaged,'--fixtures',args.fixtures,
            '--compare',baseline], expect_success=False)

receipt = dict(status='PASS', phases=phases, commands=records, negativeSqlControls=len(controls)*2,
               binarySha256=sha(args.binary), seedBinarySha256=sha(args.seed_binary),
               sourceSha256=sha(here/'main.cpp'), seedSourceSha256=sha(here/'school_fixture.cpp'),
               checkerSha256=sha(here/'check_database.py'), originalControlsSha256=sha(here/'test_checker.py'),
               verifierSha256=sha(Path(__file__)), pythonVersion=sys.version.split()[0],
               oracleSqliteVersion=sqlite3.sqlite_version)
(args.output/'receipt.json').write_text(json.dumps(receipt, indent=2)+'\n')
print('INFRASTRUCTURE_BOUNDARIES_PASS seed + 2 observation processes, 6 SQL checks, 18 retained damage controls')
