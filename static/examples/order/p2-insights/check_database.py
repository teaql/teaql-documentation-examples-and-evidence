"""Read-only SQLite oracle for Order; never seeds or implements domain storage."""
import json
import sqlite3
import sys
from pathlib import Path

if not __debug__:
    raise RuntimeError("Order oracle requires Python assertions enabled")
database, phase, fixture_path = Path(sys.argv[1]).resolve(), sys.argv[2], Path(sys.argv[3])
assert phase in ("bootstrap", "seed", "edited", "rollback-probe")
fixture = json.loads(fixture_path.read_text())
assert database.is_file(), "Native application did not create SQLite database"
with sqlite3.connect(database.as_uri() + "?mode=ro", uri=True) as connection:
    connection.row_factory = sqlite3.Row
    assert connection.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
    assert not connection.execute("PRAGMA foreign_key_check").fetchall()
    def rows(table):
        return [dict(row) for row in connection.execute(f'SELECT * FROM "{table}" ORDER BY id')]
    roots = rows("commerce_platform_data")
    statuses = rows("order_status_data")
    orders = rows("customer_order_data")
    items = rows("order_item_data")

assert len(roots) == 1 and roots[0]["id"] == 1 and roots[0]["version"] == 1
assert roots[0]["name"] == fixture["platform"]["name"]
assert roots[0]["create_time"] is not None and roots[0]["update_time"] is not None
assert [(s["id"], s["name"], s["code"], s["display_order"], s["commerce_platform"], s["version"]) for s in statuses] == [
    (1001, "Draft", "DRAFT", 1, 1, 1), (1002, "Confirmed", "CONFIRMED", 2, 1, 1), (1003, "Cancelled", "CANCELLED", 3, 1, 1)]
expected = [] if phase == "bootstrap" else fixture["orders"]
assert len(orders) == len(expected)
assert len(items) == sum(len(o["items"]) for o in expected)
by_number = {o["order_number"]: o for o in orders}
assert len(by_number) == len(expected), "Duplicate order numbers"
for order in expected:
    row = by_number[order["order_number"]]
    edited = phase == "edited" and order["order_number"] == "ORD-2026-1001"
    assert row["id"] > 0 and row["version"] == (2 if edited else 1)
    assert row["commerce_platform"] == 1 and row["order_status"] == {"DRAFT":1001,"CONFIRMED":1002,"CANCELLED":1003}[order["order_status"]]
    for field in ("buyer_reference", "currency_code", "order_note"):
        assert row[field] == order[field], (field, row)
    assert row["total_minor"] == (5100 if edited else order["total_minor"])
    assert row["create_time"] is not None and row["update_time"] is not None
    children = [i for i in items if i["customer_order"] == row["id"]]
    assert len(children) == len(order["items"])
    by_sku = {i["sku_code"]: i for i in children}
    assert len(by_sku) == len(children), "Duplicate SKU within order"
    for item in order["items"]:
        child = by_sku[item["sku_code"]]
        changed = edited and item["sku_code"] == "SKU-NOTEBOOK"
        winner = phase == "rollback-probe" and order["order_number"] == "ORD-2026-1001" and item["sku_code"] == "SKU-NOTEBOOK"
        assert child["id"] > 0 and child["version"] == (2 if changed or winner else 1)
        assert child["quantity"] == (3 if changed else item["quantity"])
        assert child["unit_price_minor"] == item["unit_price_minor"]
        assert child["line_total_minor"] == (3750 if changed else item["line_total_minor"])
        assert child["product_name"] == ("Notebook (concurrent winner)" if winner else item["product_name"])
        assert child["create_time"] is not None and child["update_time"] is not None
    assert row["total_minor"] == sum(i["line_total_minor"] for i in children)
assert all(any(o["id"] == i["customer_order"] for o in orders) for i in items), "Orphan item"
print(json.dumps({"roots": roots, "statuses": statuses, "orders": orders, "items": items}, sort_keys=True))
