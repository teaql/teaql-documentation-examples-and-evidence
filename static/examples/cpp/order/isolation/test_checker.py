"""Retain corrupted copies and exercise explicit native checks with and without -O."""
import hashlib
import json
import shutil
import sqlite3
import subprocess
import sys
from pathlib import Path
from check_database import decimal_valid

source, fixture, output = map(Path, sys.argv[1:])
output.mkdir()
checker = Path(__file__).with_name('check_database.py')
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
before = digest(source)
records = []

def run(name, database, optimized, expected):
    args = [sys.executable] + (['-O'] if optimized else []) + [str(checker), str(database), str(fixture)]
    result = subprocess.run(args, capture_output=True, timeout=30)
    (output / f'{name}-{optimized}.stdout').write_bytes(result.stdout)
    (output / f'{name}-{optimized}.stderr').write_bytes(result.stderr)
    records.append(dict(name=name, args=args, optimized=optimized, exitCode=result.returncode,
                        databaseSha256=digest(database)))
    if (result.returncode == 0) != expected:
        raise RuntimeError('Unexpected oracle outcome: ' + name)

for optimized in [False, True]:
    run('positive', source, optimized, True)
controls = {
    'root-tenant': "UPDATE commerce_platform_data SET tenant_key='TENANT-FORGED' WHERE id=2",
    'root-name': "UPDATE commerce_platform_data SET name='Forged' WHERE id=1",
    'root-version': 'UPDATE commerce_platform_data SET version=1 WHERE id=1',
    'root-time': 'UPDATE commerce_platform_data SET update_time=create_time-1 WHERE id=2',
    'constant-decimal': "UPDATE order_status_data SET display_order='99' WHERE id=1001",
    'constant-root': 'UPDATE order_status_data SET commerce_platform=2 WHERE id=1001',
    'buyer': "UPDATE customer_order_data SET buyer_reference='BUYER-B' WHERE id=1",
    'tenant': 'UPDATE customer_order_data SET commerce_platform=2 WHERE id=1',
    'number': "UPDATE customer_order_data SET order_number='ORD-FORGED' WHERE id=1",
    'note': "UPDATE customer_order_data SET order_note='Forged' WHERE id=1",
    'amount': 'UPDATE customer_order_data SET total_minor=total_minor+1 WHERE id=1',
    'currency': "UPDATE customer_order_data SET currency_code='EUR' WHERE id=1",
    'status': 'UPDATE customer_order_data SET order_status=1002 WHERE id=1',
    'order-version': 'UPDATE customer_order_data SET version=2 WHERE id=1',
    'order-time': 'UPDATE customer_order_data SET update_time=create_time+1 WHERE id=1',
    'item-parent': 'UPDATE order_item_data SET customer_order=2 WHERE id=1',
    'item-name': "UPDATE order_item_data SET product_name='Forged' WHERE id=1",
    'item-quantity': 'UPDATE order_item_data SET quantity=quantity+1 WHERE id=1',
    'item-price': 'UPDATE order_item_data SET unit_price_minor=unit_price_minor+1 WHERE id=1',
    'item-total': 'UPDATE order_item_data SET line_total_minor=line_total_minor+1 WHERE id=1',
    'item-version': 'UPDATE order_item_data SET version=2 WHERE id=1',
    'item-time': 'UPDATE order_item_data SET update_time=create_time+1 WHERE id=1',
    'id-floor': "UPDATE teaql_id_space SET current_level=current_level+1 WHERE type_name='order_item'",
}
for name, sql in controls.items():
    database = output / (name + '.sqlite')
    shutil.copy2(source, database)
    with sqlite3.connect(database) as db:
        db.create_function('teaql_decimal_valid', 1, decimal_valid, deterministic=True)
        db.execute(sql)
    for optimized in [False, True]:
        run(name, database, optimized, False)
if digest(source) != before:
    raise RuntimeError('Source database changed')
(output / 'receipt.json').write_text(json.dumps(dict(status='PASS', sourceSha256=before,
    negativeChecks=len(controls)*2, controls=controls, executions=records), indent=2) + '\n')
print('ORDER_ISOLATION_CHECKER_CONTROLS_OK', len(controls)*2)
