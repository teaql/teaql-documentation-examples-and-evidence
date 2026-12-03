#!/usr/bin/env python3
"""Independent read-only scalar-storage oracle; all checks survive python -O."""
import argparse
from datetime import datetime, timezone
from decimal import Decimal
import hashlib
import json
import math
from pathlib import Path
import re
import sqlite3


def require(condition, message):
    if not condition:
        raise ValueError(message)


def inspect(database, fixture):
    require(database.is_file(), 'Database must exist')
    inputs = json.loads(json.loads(fixture.read_text())['fullPayload'])
    with sqlite3.connect(database.resolve().as_uri() + '?mode=ro', uri=True) as connection:
        connection.row_factory = sqlite3.Row
        require(connection.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'Integrity failure')
        require(not connection.execute('PRAGMA foreign_key_check').fetchall(), 'Foreign key failure')
        names = [row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
        require(names == ['scalar_subtype_data', 'scalar_type_probe_data', 'teaql_id_space', 'type_platform_data'], 'Complete modeled table set')
        tables = {name: [dict(row) for row in connection.execute('SELECT * FROM "' + name + '" ORDER BY 1')] for name in names}
        require(tables['type_platform_data'] == [{'id': 1, 'name': 'Scalar Type Conformance', 'version': 1}], 'Exact root/bootstrap')
        require(tables['scalar_subtype_data'] == [], 'Native parent view does not persist a child row')
        require(tables['teaql_id_space'] == [{'type_name': 'type_platform', 'current_level': 1}, {'type_name': 'scalar_type_probe', 'current_level': 1}], 'Exact per-entity ID floors')
        rows = tables['scalar_type_probe_data']
        require(len(rows) == 1, 'One business row')
        row = rows[0]
        fields = {re.sub(r'(?<!^)(?=[A-Z])', '_', key).lower(): value for key, value in inputs.items()}
        require(set(row) == set(fields) | {'id', 'version', 'create_time', 'update_time', 'type_platform'}, 'Complete scalar storage columns')
        require((row['id'], row['version'], row['type_platform']) == (1, 1, 1), 'Authoritative identity/version/root')
        require(type(row['create_time']) is int and row['create_time'] > 0 and row['update_time'] == row['create_time'], 'Create/update timestamp fixes')
        for name, expected in fields.items():
            actual = row[name]
            if expected is None:
                require(actual is None, 'Loaded NULL: ' + name)
            elif name.endswith('_decimal'):
                require(type(actual) is str and actual == expected and Decimal(actual).is_finite() and Decimal(actual) == Decimal(expected), 'Exact Decimal text/coefficient/scale: ' + name)
            elif name.endswith('_long'):
                require(type(actual) is int and actual == int(expected), 'Signed Long exact: ' + name)
            elif name.endswith('_integer'):
                require(type(actual) is int and actual == expected, 'Logical Integer exact: ' + name)
            elif name.endswith('_boolean'):
                require(type(actual) is int and actual == int(expected), 'Boolean carrier: ' + name)
            elif name.endswith('_float') or name.endswith('_double'):
                require(type(actual) is float and math.isfinite(actual) and actual == expected, 'Exact binary fixture scalar: ' + name)
            elif name.endswith('_datetime'):
                delta = datetime.fromisoformat(expected.replace('Z', '+00:00')).astimezone(timezone.utc) - datetime(1970, 1, 1, tzinfo=timezone.utc)
                millis = (delta.days * 86400 + delta.seconds) * 1000 + delta.microseconds // 1000
                require(type(actual) is int and actual == millis, 'Exact epoch milliseconds: ' + name)
            elif name.endswith('_json'):
                require(type(actual) is str and json.loads(actual) == expected, 'Nested JSON text: ' + name)
            else:
                require(type(actual) is str and actual == expected, 'Exact Unicode/text/date/time: ' + name)
    digest = hashlib.sha256(json.dumps(tables, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return {'status': 'PASS', 'snapshotSha256': digest, 'tables': tables}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('database', type=Path)
    parser.add_argument('fixture', type=Path)
    args = parser.parse_args()
    print(json.dumps(inspect(args.database, args.fixture), sort_keys=True, ensure_ascii=False))
