"""Create retained schema-valid damaged copies and require rejection in both Python modes."""
import hashlib
import json
import shutil
import sqlite3
import subprocess
import sys
from pathlib import Path
from check_database import decimal_valid

database, fixture, output = map(Path, sys.argv[1:])
output.mkdir()
checker = Path(__file__).with_name('check_database.py')
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
before = digest(database)
controls = {
    'name': "UPDATE school_data SET name='Changed Academy' WHERE id=1",
    'capacity': 'UPDATE school_data SET student_capacity=101 WHERE id=1',
    'active': 'UPDATE school_data SET active=0 WHERE id=1',
    'date': "UPDATE school_data SET established_date='2020-01-02' WHERE id=1",
    'root-reference': 'UPDATE school_data SET platform=2 WHERE id=1',
    'type-reference': 'UPDATE school_data SET school_type=1002 WHERE id=1',
    'version': 'UPDATE school_data SET version=2 WHERE id=1',
    'creation-time': 'UPDATE school_data SET create_time=0 WHERE id=1',
    'update-time': 'UPDATE school_data SET update_time=create_time+1 WHERE id=1',
    'root-url': "UPDATE platform_data SET base_url='https://changed.example.com' WHERE id=1",
    'constant-decimal': "UPDATE school_type_data SET display_order='9' WHERE id=1001",
    'id-floor': "UPDATE teaql_id_space SET current_level=4 WHERE type_name='school'",
}
records = []

def run(name, db, optimized, expected):
    args = [sys.executable] + (['-O'] if optimized else []) + [str(checker), str(db), str(fixture)]
    result = subprocess.run(args, capture_output=True, timeout=30)
    (output / f'{name}-{optimized}.stdout').write_bytes(result.stdout)
    (output / f'{name}-{optimized}.stderr').write_bytes(result.stderr)
    records.append(dict(name=name, optimized=optimized, args=args, exitCode=result.returncode, databaseSha256=digest(db)))
    if (result.returncode == 0) != expected:
        raise RuntimeError('Wrong checker outcome: ' + name)

for optimized in [False, True]:
    run('positive', database, optimized, True)
for name, sql in controls.items():
    copy = output / (name + '.sqlite')
    shutil.copy2(database, copy)
    with sqlite3.connect(copy) as db:
        db.create_function('teaql_decimal_valid', 1, decimal_valid, deterministic=True)
        db.execute(sql)
    for optimized in [False, True]:
        run(name, copy, optimized, False)
if digest(database) != before:
    raise RuntimeError('Original database changed')
(output / 'receipt.json').write_text(json.dumps(dict(status='PASS', negativeChecks=24,
    databaseSha256=before, controls=controls, executions=records), indent=2) + '\n')
print('QUERY_PROFILE_CHECKER_CONTROLS_OK', 24)
