"""Compare every physical column with a fixture-verified initial snapshot.

Usage: python check_nullable.py DATABASE BASELINE_JSON initial|null|known
BASELINE_JSON is emitted by types/check_database.py before any edit.
"""
import copy
import json
from pathlib import Path
import sqlite3
import sys


def require(condition, message):
    if not condition:
        raise ValueError(message)


def snapshot(database, baseline, state):
    require(state in ['initial', 'null', 'known'], 'Unknown state')
    require(database.is_file(), 'Database must exist')
    expected = copy.deepcopy(baseline['tables'])
    with sqlite3.connect(database.resolve().as_uri()+'?mode=ro', uri=True) as db:
        db.row_factory = sqlite3.Row
        require(db.execute('PRAGMA integrity_check').fetchone()[0]=='ok', 'Integrity')
        require(not db.execute('PRAGMA foreign_key_check').fetchall(), 'Foreign keys')
        names = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
        require(names == sorted(expected), 'Complete modeled table set')
        actual = {n:[dict(r) for r in db.execute('SELECT * FROM "'+n+'" ORDER BY 1')] for n in names}
    if state != 'initial':
        require(len(actual['scalar_type_probe_data'])==1, 'Exactly one scalar row')
        row = actual['scalar_type_probe_data'][0]
        target = expected['scalar_type_probe_data'][0]
        require(type(row['update_time']) is int and row['update_time']>=target['update_time'], 'Update timestamp')
        target.update(optional_boolean=None if state=='null' else 1,
                      optional_string=None if state=='null' else 'Now known',
                      version=2 if state=='null' else 3, update_time=row['update_time'])
    require(actual == expected, 'All-column nullable delta differs')
    return dict(status='PASS', state=state, tables=actual)


if __name__=='__main__':
    database, baseline, state = sys.argv[1:]
    print(json.dumps(snapshot(Path(database), json.loads(Path(baseline).read_text()), state), sort_keys=True))
