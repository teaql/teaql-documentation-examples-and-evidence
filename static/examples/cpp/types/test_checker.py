#!/usr/bin/env python3
"""Corrupt only new retained database copies; verify ordinary and -O rejection."""
import argparse
from decimal import Decimal, InvalidOperation
import json
import re
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('database', type=Path)
parser.add_argument('fixture', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
args.output.mkdir()  # Never overwrite/delete databases from an earlier attempt.
checker = Path(__file__).with_name('check_database.py')
controls = [
    ('decimal-last-digit', 'scalar_type_probe_data', 'required_decimal', '12345678901234567890.12345679'),
    ('long-extreme', 'scalar_type_probe_data', 'required_long', 9223372036854775806),
    ('time-nanos', 'scalar_type_probe_data', 'required_time', '23:59:59.123456788'),
    ('timestamp-millisecond', 'scalar_type_probe_data', 'required_datetime', 1709251199124),
    ('null-to-empty', 'scalar_type_probe_data', 'optional_string', ''),
    ('nested-json', 'scalar_type_probe_data', 'required_json', '{"items":[true,null,4],"message":"类型 🌱"}'),
    ('root-version', 'type_platform_data', 'version', 2),
    ('identity-floor', 'teaql_id_space', 'current_level', 2),
]
results = []
for name, table, field, value in controls:
    copy = args.output / (name + '.sqlite')
    shutil.copy2(args.database, copy)
    with sqlite3.connect(copy) as connection:
        # The ordinary Python SQLite connection lacks this provider function.
        # Register a real independent validator; do not make CHECK predicates
        # unconditionally true. Every corruption below remains a valid scalar.
        def decimal_valid(value):
            if not isinstance(value, str) or not re.fullmatch(r"-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?", value):
                return 0
            try:
                parsed = Decimal(value)
                parts = parsed.as_tuple()
                coefficient = int(''.join(map(str, parts.digits)))
                return int(parsed.is_finite() and -28 <= parts.exponent <= 0 and coefficient <= 79228162514264337593543950335)
            except (InvalidOperation, ValueError):
                return 0
        connection.create_function('teaql_decimal_valid', 1, decimal_valid, deterministic=True)
        connection.execute('UPDATE "' + table + '" SET "' + field + '"=?', (value,))
    for options in [[], ['-O']]:
        process = subprocess.run([sys.executable, *options, str(checker), str(copy), str(args.fixture)], capture_output=True, text=True, timeout=30)
        label = name + ('-optimized' if options else '-ordinary')
        (args.output / (label + '.stdout')).write_text(process.stdout)
        (args.output / (label + '.stderr')).write_text(process.stderr)
        results.append({'name': label, 'exitCode': process.returncode})
        if process.returncode == 0:
            raise RuntimeError('Checker accepted corrupted scalar data: ' + label)
(args.output / 'receipt.json').write_text(json.dumps({'status': 'PASS', 'cases': results, 'databases': 'All eight owned corrupted copies retained; original fixture/database unchanged'}, indent=2) + '\n')
print('SCALAR_CPP_CHECKER_CONTROLS_OK', len(results))
