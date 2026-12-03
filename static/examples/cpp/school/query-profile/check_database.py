"""Independent read-only native School fixture oracle; checks survive python -O."""
import json
import re
import sqlite3
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def decimal_valid(value):
    if not isinstance(value, str) or not re.fullmatch(r'-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?', value):
        return 0
    try:
        number = Decimal(value)
        parts = number.as_tuple()
        coefficient = int(''.join(map(str, parts.digits)))
        return int(number.is_finite() and -28 <= parts.exponent <= 0 and
                   coefficient <= 79228162514264337593543950335)
    except (InvalidOperation, ValueError):
        return 0


def timestamp(row):
    require(type(row['create_time']) is int and row['create_time'] > 0 and
            row['update_time'] == row['create_time'], 'exact initial timestamps')


def snapshot(database, fixture):
    before = database.read_bytes()
    with sqlite3.connect(database.resolve().as_uri() + '?mode=ro', uri=True) as db:
        db.create_function('teaql_decimal_valid', 1, decimal_valid, deterministic=True)
        db.row_factory = sqlite3.Row
        require(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'integrity')
        require(not db.execute('PRAGMA foreign_key_check').fetchall(), 'foreign keys')
        state = {key: [dict(row) for row in db.execute('SELECT * FROM ' + table + ' ORDER BY ' + order)]
                 for key, table, order in [('platforms', 'platform_data', 'id'),
                                           ('types', 'school_type_data', 'id'),
                                           ('schools', 'school_data', 'id'),
                                           ('idFloors', 'teaql_id_space', 'type_name')]}
    require(before == database.read_bytes(), 'oracle changed DB bytes')
    require(len(state['platforms']) == 1, 'one platform')
    platform = state['platforms'][0]
    require(set(platform) == {'id', 'name', 'base_url', 'create_time', 'update_time', 'version'},
            'all physical platform columns')
    require(platform['id'] == 1 and platform['version'] == 1, 'platform identity/version')
    require(all(platform[key] == value for key, value in fixture['platform'].items()), 'exact platform values')
    timestamp(platform)
    require(state['types'] == [dict(id=1001, name='Primary', code='PRIMARY', display_order='1', version=1, platform=1),
                               dict(id=1002, name='Secondary', code='SECONDARY', display_order='2', version=1, platform=1)],
            'exact native Decimal text/constants')
    require(len(state['schools']) == len(fixture['schools']) == 3, 'all three schools remain stored')
    columns = {'id', 'name', 'address', 'established_date', 'student_capacity', 'active', 'create_time',
               'update_time', 'version', 'platform', 'school_type'}
    for index, (row, expected) in enumerate(zip(state['schools'], fixture['schools']), 1):
        require(set(row) == columns, 'all physical School columns')
        require(row['id'] == index and row['version'] == 1 and row['platform'] == 1 and row['school_type'] == 1001,
                'exact identity/references/version')
        require(row['name'] == expected['name'] and row['address'] == fixture['address'] and
                row['established_date'] == fixture['established_date'], 'exact text/date fields')
        require(type(row['student_capacity']) is int and row['student_capacity'] == expected['student_capacity'],
                'exact integer capacity')
        require(type(row['active']) is int and row['active'] == int(expected['active']), 'exact stored Boolean')
        timestamp(row)
    require(state['idFloors'] == [dict(type_name=name, current_level=floor) for name, floor in
                                 sorted({'platform': 1, 'school_type': 1002, 'school': 3}.items())],
            'exact per-entity ID floors')
    require(sum(row['student_capacity'] for row in state['schools']) == 600 and
            sum(row['student_capacity'] for row in state['schools'] if row['active']) == 300,
            'physical and authorized population sums')
    return state


if __name__ == '__main__':
    database, fixture = map(Path, sys.argv[1:])
    print(json.dumps(snapshot(database, json.loads(fixture.read_text())), sort_keys=True))
