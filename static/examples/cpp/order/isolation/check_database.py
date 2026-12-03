"""Read-only native SQLite isolation oracle; every check survives python -O.

The retained seven-runtime oracle remains separate and unchanged. This checks
all native columns, DECIMAL_TEXT constants, ID floors and exact mutation deltas.
"""
import copy
import json
import re
from decimal import Decimal, InvalidOperation
import sqlite3
import sys
from pathlib import Path


def decimal_valid(value):
    if not isinstance(value, str) or not re.fullmatch(r"-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?", value):
        return 0
    try:
        parsed = Decimal(value)
        parts = parsed.as_tuple()
        coefficient = int(''.join(map(str, parts.digits)))
        return int(parsed.is_finite() and -28 <= parts.exponent <= 0 and
                   coefficient <= 79228162514264337593543950335)
    except (InvalidOperation, ValueError):
        return 0


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def timestamp(row, edited=False):
    require(type(row['create_time']) is int and row['create_time'] > 0,
            'positive creation timestamp')
    require(type(row['update_time']) is int and row['update_time'] >= row['create_time'],
            'ordered update timestamp')
    if not edited:
        require(row['update_time'] == row['create_time'], 'initial timestamps match')


def load(database):
    before = database.read_bytes()
    with sqlite3.connect(database.resolve().as_uri() + '?mode=ro', uri=True) as db:
        db.create_function('teaql_decimal_valid', 1, decimal_valid, deterministic=True)
        db.row_factory = sqlite3.Row
        require(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'integrity')
        require(not db.execute('PRAGMA foreign_key_check').fetchall(), 'foreign keys')
        tables = {'roots': 'commerce_platform_data', 'statuses': 'order_status_data',
                  'orders': 'customer_order_data', 'items': 'order_item_data',
                  'idFloors': 'teaql_id_space'}
        state = {key: [dict(row) for row in db.execute(
            'SELECT * FROM ' + table + ' ORDER BY ' + ('type_name' if key == 'idFloors' else 'id'))]
                 for key, table in tables.items()}
    require(before == database.read_bytes(), 'oracle changed database bytes')
    return state


def seed(state, fixture):
    roots, orders, items = (state[k] for k in ('roots', 'orders', 'items'))
    require(len(roots) == 2 and [r['id'] for r in roots] == [1, 2], 'two root identities')
    for index, (row, expected) in enumerate(zip(roots, fixture['tenants'])):
        require(set(row) == {'id', 'name', 'tenant_key', 'version', 'create_time', 'update_time'},
                'all root columns')
        require(row['name'] == expected['name'] and row['tenant_key'] == expected['key'],
                'exact root names and tenant keys')
        require(row['version'] == (2 if index == 0 else 1), 'bootstrap edit and inserted root versions')
        timestamp(row, edited=index == 0)
    statuses = [dict(id=1001+n, name=name, code=code, display_order=str(n+1),
                     commerce_platform=1, version=1)
                for n, (name, code) in enumerate([('Draft', 'DRAFT'), ('Confirmed', 'CONFIRMED'),
                                                 ('Cancelled', 'CANCELLED')])]
    require(state['statuses'] == statuses, 'exact native DECIMAL_TEXT global constants')
    require(len(orders) == 8 and len(items) == 16, '8 orders / 16 items')
    require([r['id'] for r in orders] == list(range(1, 9)), 'order identities')
    require([r['id'] for r in items] == list(range(1, 17)), 'item identities')
    order_columns = {'id', 'commerce_platform', 'order_status', 'order_number', 'buyer_reference',
                     'currency_code', 'total_minor', 'order_note', 'create_time', 'update_time', 'version'}
    item_columns = {'id', 'customer_order', 'sku_code', 'product_name', 'quantity',
                    'unit_price_minor', 'line_total_minor', 'create_time', 'update_time', 'version'}
    for root in roots:
        for buyer in fixture['buyers']:
            population = [o for o in orders if o['commerce_platform'] == root['id']
                          and o['buyer_reference'] == buyer]
            require(len(population) == fixture['ordersPerBuyer'], 'bounded tenant/buyer population')
            require({o['order_number'] for o in population} == set(fixture['orderNumbers']),
                    'duplicated business numbers per population')
            for order in population:
                require(set(order) == order_columns, 'all physical order columns')
                require(order['version'] == 1 and order['order_status'] == 1001, 'order version/status')
                require(order['currency_code'] == fixture['currency'] and
                        type(order['total_minor']) is int and order['total_minor'] == fixture['totalMinor'],
                        'exact order currency/amount')
                require(order['order_note'] == 'Original ' + root['tenant_key'] + ' ' + buyer,
                        'exact tenant/buyer note')
                timestamp(order)
                children = [i for i in items if i['customer_order'] == order['id']]
                require(len(children) == len(fixture['items']), 'owned item cardinality')
                require({i['sku_code'] for i in children} == {i['sku'] for i in fixture['items']},
                        'exact owned SKU set')
                for expected in fixture['items']:
                    child = next(i for i in children if i['sku_code'] == expected['sku'])
                    require(set(child) == item_columns, 'all physical item columns')
                    require(child['product_name'] == expected['sku'] and child['version'] == 1,
                            'exact child name/version')
                    for key, source in [('quantity', 'quantity'), ('unit_price_minor', 'unitPriceMinor'),
                                        ('line_total_minor', 'lineTotalMinor')]:
                        require(type(child[key]) is int and child[key] == expected[source],
                                'exact child scalar ' + key)
                    require(child['line_total_minor'] == child['quantity'] * child['unit_price_minor'],
                            'item arithmetic')
                    timestamp(child)
                require(order['total_minor'] == sum(i['line_total_minor'] for i in children),
                        'order arithmetic')
    require(all(any(o['id'] == i['customer_order'] for o in orders) for i in items), 'no orphan items')
    require(state['idFloors'] == [dict(type_name=name, current_level=floor) for name, floor in
                                 sorted({'commerce_platform': 2, 'order_status': 1003,
                                         'customer_order': 8, 'order_item': 16}.items())],
            'exact per-entity ID floors and columns')


def main():
    database, fixture_path = map(Path, sys.argv[1:3])
    fixture = json.loads(fixture_path.read_text())
    state = load(database)
    if len(sys.argv) == 3:
        seed(state, fixture)
    else:
        require(len(sys.argv) == 5, 'database fixture [baseline spec]')
        baseline, spec = (json.loads(Path(p).read_text()) for p in sys.argv[3:])
        seed(baseline, fixture)
        expected = copy.deepcopy(baseline)
        mutation = spec.get('mutation')
        if mutation:
            require((mutation['table'], mutation['field']) in
                    [('orders', 'order_note'), ('items', 'product_name')], 'allowed mutation target')
            row = next(r for r in expected[mutation['table']] if r['id'] == mutation['id'])
            actual = next(r for r in state[mutation['table']] if r['id'] == mutation['id'])
            require(type(actual['update_time']) is int and actual['update_time'] >= row['update_time'],
                    'mutation timestamp')
            row.update({mutation['field']: mutation['value'], 'version': row['version'] + 1,
                        'update_time': actual['update_time']})
        require(state == expected, 'unexpected field, identity, tenant, relation, timestamp, version or ID floor')
    print(json.dumps(state, sort_keys=True))


if __name__ == '__main__':
    main()
