"""All-column SQLite oracle for the documented additive School regeneration.

Usage: check_database.py capture|prepare|save|read DATABASE BASELINE_JSON
Capture once before regeneration. All acceptance checks remain active under -O.
"""
from copy import deepcopy
from decimal import Decimal, InvalidOperation
import json
from pathlib import Path
import re
import sqlite3
import sys


def require(condition, message):
    if not condition:
        raise ValueError(message)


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


def validate_baseline(tables):
    require(sorted(tables) == ['platform_data', 'school_data', 'school_type_data', 'teaql_id_space'], 'Exact baseline tables')
    root = tables['platform_data']
    require(len(root) == 1, 'One root')
    timestamp = root[0]['create_time']
    require(type(timestamp) is int and timestamp > 0, 'Root clock')
    require(root == [dict(id=1, name='Campus Learning Platform', base_url='https://campus.example.com', create_time=timestamp, update_time=timestamp, version=1)], 'Complete root values')
    require(tables['school_type_data'] == [dict(id=1001, name='Primary', code='PRIMARY', display_order='1', version=1, platform=1), dict(id=1002, name='Secondary', code='SECONDARY', display_order='2', version=1, platform=1)], 'Complete constant values')
    require(tables['teaql_id_space'] == [dict(type_name='platform', current_level=1), dict(type_name='school', current_level=5), dict(type_name='school_type', current_level=1002)], 'Exact baseline ID floors')
    rows = tables['school_data']
    inputs = [('Riverside Primary School', 800, 1, 1001), ('North Primary School', 300, 1, 1001), ('West Primary School', 500, 1, 1001), ('Lakeside Secondary School', 1200, 1, 1002), ('Hill Secondary School', 500, 0, 1002)]
    require(len(rows) == 5, 'Five original schools')
    for index, (row, (name, capacity, active, kind)) in enumerate(zip(rows, inputs)):
        created, updated = row['create_time'], row['update_time']
        require(type(created) is int and type(updated) is int and 0 < created <= updated, 'Baseline clocks')
        if index:
            require(created == updated, 'Unedited school clock')
        require(row == dict(id=index+1, name=name, student_capacity=capacity, active=active, school_type=kind, platform=1, established_date='1995-09-01', address='99 Updated Road, Springfield' if index == 0 else '12 River Road, Springfield', version=4 if index == 0 else 1, create_time=created, update_time=updated), 'All baseline School columns')


def inspect(database, phase, baseline_path):
    require(phase in ['capture', 'prepare', 'save', 'read'], 'Known phase')
    require(database.is_file(), 'Database exists')
    before = database.read_bytes()
    with sqlite3.connect(database.resolve().as_uri()+'?mode=ro', uri=True) as db:
        db.create_function('teaql_decimal_valid', 1, decimal_valid, deterministic=True)
        db.row_factory = sqlite3.Row
        require(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'Integrity')
        require(not db.execute('PRAGMA foreign_key_check').fetchall(), 'Foreign keys')
        names = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
        require(names == ['platform_data', 'school_data', 'school_type_data', 'teaql_id_space'], 'Exact modeled tables')
        tables = {name: [dict(row) for row in db.execute('SELECT * FROM "'+name+'" ORDER BY 1')] for name in names}
        schema = [dict(row) for row in db.execute('PRAGMA table_info(school_data)')]
    require(database.read_bytes() == before, 'Read-only checker changed database bytes')
    if phase == 'capture':
        validate_baseline(tables)
        require(not baseline_path.exists(), 'Never overwrite an existing baseline')
        baseline_path.write_text(json.dumps(tables, indent=2)+'\n')
    else:
        baseline = json.loads(baseline_path.read_text())
        validate_baseline(baseline)
        expected = deepcopy(baseline)
        for row in expected['school_data']:
            row['inspection_note'] = None
        if phase != 'prepare':
            updated = tables['school_data'][0]['update_time']
            require(type(updated) is int and updated >= baseline['school_data'][0]['update_time'], 'Update clock ordering')
            expected['school_data'][0].update(inspection_note='Inspected after model regeneration', version=5, update_time=updated)
        require(tables == expected, 'Unexpected full-table delta after regeneration')
        field = [row for row in schema if row['name'] == 'inspection_note']
        require(len(field) == 1 and field[0]['type'] == 'VARCHAR(100)' and field[0]['notnull'] == 0 and field[0]['dflt_value'] is None and field[0]['pk'] == 0, 'Exact nullable VARCHAR(100) column without fabricated default')
    return dict(status='PASS', phase=phase, tables=tables, schoolSchema=schema)


if __name__ == '__main__':
    print(json.dumps(inspect(Path(sys.argv[2]), sys.argv[1], Path(sys.argv[3])), sort_keys=True))
