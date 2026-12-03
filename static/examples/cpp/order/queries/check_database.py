"""Strict read-only C++ SQLite oracle for the unchanged Order query fixtures.

Decimal status ordering has the native DECIMAL_TEXT representation. The older
seven-runtime checker, which expects numeric SQLite cells, is retained verbatim.
This checker uses explicit checks so python -O retains every condition.
"""
import json, sqlite3, sys
from pathlib import Path

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

database, fixture_path = map(Path, sys.argv[1:])
fixture = json.loads(fixture_path.read_text())
with sqlite3.connect(database.resolve().as_uri() + '?mode=ro', uri=True) as db:
    db.row_factory = sqlite3.Row
    require(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'integrity')
    require(not db.execute('PRAGMA foreign_key_check').fetchall(), 'foreign keys')
    tables = {'roots': 'commerce_platform_data', 'statuses': 'order_status_data',
              'orders': 'customer_order_data', 'items': 'order_item_data'}
    snapshot = {key: [dict(row) for row in db.execute('SELECT * FROM ' + table + ' ORDER BY id')]
                for key, table in tables.items()}
    metadata = [dict(row) for row in db.execute('SELECT * FROM teaql_id_space ORDER BY type_name')]
    snapshot['idFloors'] = metadata
require(len(snapshot['roots']) == 1, 'one root')
root = snapshot['roots'][0]
require(set(root) == {'id','name','create_time','update_time','version'}, 'all root columns')
require(root['id'] == 1 and root['version'] == 1 and root['name'] == fixture['platform']['name'], 'root identity/name/version')
require(type(root['create_time']) is int and root['create_time'] > 0 and root['update_time'] == root['create_time'], 'root timestamps')
expected_statuses = [dict(id=1001+n, name=name, code=code, display_order=str(n+1), commerce_platform=1, version=1)
                     for n,(name,code) in enumerate([('Draft','DRAFT'),('Confirmed','CONFIRMED'),('Cancelled','CANCELLED')])]
require(snapshot['statuses'] == expected_statuses, 'exact constants including native Decimal text')
orders, items = snapshot['orders'], snapshot['items']
require(len(orders) == len(fixture['orders']), 'order cardinality')
require(len(items) == sum(len(o['items']) for o in fixture['orders']), 'item cardinality')
require([o['id'] for o in orders] == list(range(1,len(orders)+1)), 'per-entity order IDs')
require([i['id'] for i in items] == list(range(1,len(items)+1)), 'per-entity item IDs')
by_number = {o['order_number']:o for o in orders}
require(len(by_number) == len(orders), 'unique order numbers')
order_columns = {'id','commerce_platform','order_status','order_number','buyer_reference','currency_code','total_minor','order_note','create_time','update_time','version'}
item_columns = {'id','customer_order','sku_code','product_name','quantity','unit_price_minor','line_total_minor','create_time','update_time','version'}
for expected in fixture['orders']:
    require(expected['order_number'] in by_number, 'fixture order exists')
    actual = by_number[expected['order_number']]
    require(set(actual) == order_columns, 'all physical order columns')
    for key in ['order_number','buyer_reference','currency_code','total_minor','order_note']:
        require(actual[key] == expected[key] and type(actual[key]) is type(expected[key]), 'order scalar '+key)
    require(actual['commerce_platform'] == 1 and actual['order_status'] == {'DRAFT':1001,'CONFIRMED':1002,'CANCELLED':1003}[expected['order_status']] and actual['version'] == 1, 'order references/version')
    require(type(actual['create_time']) is int and actual['create_time'] > 0 and actual['update_time'] == actual['create_time'], 'order timestamps')
    children = [i for i in items if i['customer_order'] == actual['id']]
    require(len(children) == len(expected['items']), 'owned child cardinality')
    by_sku = {i['sku_code']:i for i in children}
    require(len(by_sku) == len(children), 'per-parent unique SKU')
    for wanted in expected['items']:
        require(wanted['sku_code'] in by_sku, 'fixture child exists')
        child = by_sku[wanted['sku_code']]
        require(set(child) == item_columns, 'all physical item columns')
        for key in ['sku_code','product_name','quantity','unit_price_minor','line_total_minor']:
            require(child[key] == wanted[key] and type(child[key]) is type(wanted[key]), 'child scalar '+key)
        require(child['version'] == 1 and child['line_total_minor'] == child['quantity']*child['unit_price_minor'], 'child arithmetic/version')
        require(type(child['create_time']) is int and child['create_time'] > 0 and child['update_time'] == child['create_time'], 'child timestamps')
    require(actual['total_minor'] == sum(i['line_total_minor'] for i in children), 'order money arithmetic')
require(all(any(o['id'] == i['customer_order'] for o in orders) for i in items), 'no orphan')
expected_floors = {'commerce_platform':1,'order_status':1003,'customer_order':len(orders),'order_item':len(items)}
require({row['type_name']:row['current_level'] for row in metadata} == expected_floors, 'all identity floors')
print(json.dumps(snapshot,sort_keys=True))
