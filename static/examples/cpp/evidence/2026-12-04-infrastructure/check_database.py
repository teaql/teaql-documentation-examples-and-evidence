#!/usr/bin/env python3
"""Independently validate C++ consumer fixtures using read-only SQLite."""
import argparse
import hashlib
import json
from pathlib import Path
import sqlite3


def require(condition, message):
    if not condition:
        raise ValueError(message)


def inspect(model, database, fixture_root):
    require(database.is_file(), "Consumer database is missing")
    connection = sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True)
    try:
        require(connection.execute("PRAGMA integrity_check").fetchone() == ("ok",),
                "SQLite integrity check failed")
        require(connection.execute("PRAGMA foreign_key_check").fetchall() == [],
                "Foreign-key violations")
        fixture = json.loads((fixture_root / model / ("advanced/fixture.json" if model == "school"
                                                     else "fixture.json")).read_text())
        floors = dict(connection.execute("SELECT type_name,current_level FROM teaql_id_space"))
        if model == "school":
            actual = connection.execute(
                "SELECT name,student_capacity,active,address,school_type,version "
                "FROM school_data ORDER BY id").fetchall()
            expected = [(row["name"], row["capacity"], int(row["active"]),
                         "99 Updated Road, Springfield" if index == 0 else fixture["address"],
                         1001 if row["type"] == "PRIMARY" else 1002, 4 if index == 0 else 1)
                        for index, row in enumerate(fixture["schools"])]
            require(actual == expected, "School persisted fixture/edit/version mismatch")
            require(connection.execute("SELECT id,version FROM platform_data").fetchall() == [(1, 1)],
                    "Duplicate or rewritten School root")
            require(connection.execute("SELECT id,code,version FROM school_type_data ORDER BY id").fetchall()
                    == [(1001, "PRIMARY", 1), (1002, "SECONDARY", 1)], "School constant mismatch")
            require(floors == {"platform": 1, "school_type": 1002, "school": 5},
                    "School per-entity ID floor mismatch")
        else:
            orders = connection.execute(
                "SELECT id,order_number,buyer_reference,currency_code,total_minor,order_note,"
                "order_status,version FROM customer_order_data ORDER BY order_number").fetchall()
            require(len(orders) == len(fixture["orders"]), "Order count mismatch")
            for index, (actual, expected) in enumerate(zip(orders, fixture["orders"])):
                order_id, *values = actual
                require(values == [expected["order_number"], expected["buyer_reference"],
                                   expected["currency_code"], 2500 if index == 0 else 3850,
                                   expected["order_note"], 1002 if index == 0 else 1001,
                                   2 if index == 0 else 1], "Order persisted edit/version mismatch")
                lines = connection.execute(
                    "SELECT sku_code,product_name,quantity,unit_price_minor,line_total_minor,version "
                    "FROM order_item_data WHERE customer_order=? ORDER BY id", (order_id,)).fetchall()
                require(len(lines) == 2, "Physical child count changed")
                for item_index, (line, item) in enumerate(zip(lines, expected["items"])):
                    require(line == (item["sku_code"], item["product_name"], item["quantity"],
                                     item["unit_price_minor"], item["line_total_minor"],
                                     -2 if index == 0 and item_index == 1 else 1),
                            "Order child/tombstone mismatch")
                require(sum(line[4] for line in lines if line[5] > 0) == values[3],
                        "Live child arithmetic differs from root")
            require(connection.execute("SELECT id,version FROM commerce_platform_data").fetchall()
                    == [(1, 1)], "Duplicate or rewritten Order root")
            require(connection.execute("SELECT id,code,version FROM order_status_data ORDER BY id").fetchall()
                    == [(1001, "DRAFT", 1), (1002, "CONFIRMED", 1), (1003, "CANCELLED", 1)],
                    "Order constant mismatch")
            require(floors == {"commerce_platform": 1, "order_status": 1003,
                               "customer_order": 3, "order_item": 6}, "Order per-entity ID floor mismatch")
        tables = {}
        for (name,) in connection.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"):
            quoted = '"' + name.replace('"', '""') + '"'
            tables[name] = sorted(connection.execute("SELECT * FROM " + quoted).fetchall(), key=repr)
        digest = hashlib.sha256(json.dumps(tables, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        return {"model": model, "status": "PASS", "snapshotSha256": digest,
                "tables": {name: len(rows) for name, rows in tables.items()}, "idFloors": floors}
    finally:
        connection.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", choices=["school", "order"], required=True)
    parser.add_argument("--database", type=Path, required=True)
    parser.add_argument("--fixtures", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--compare", type=Path)
    args = parser.parse_args()
    result = inspect(args.model, args.database, args.fixtures)
    if args.compare:
        previous = json.loads(args.compare.read_text())
        require(result == previous, "Readback/schema ensure wrote to the persisted fixture")
    print(json.dumps(result, indent=2) )
