#!/usr/bin/env python3
"""Strict read-only C++ projection of the original School advanced physical oracle.

The fixture and logical expectations are unchanged. C++ stores the modeled
Decimal display_order as exact text; check that declared representation and its
Decimal value explicitly rather than inheriting another runtime's Python int.
All checks remain active under Python -O.
"""
import argparse
from decimal import Decimal, InvalidOperation
import hashlib
import json
from pathlib import Path
import re
import sqlite3


def require(condition, message):
    if not condition:
        raise ValueError(message)


def inspect(database, phase, fixture_path):
    mutations = {"transaction-commit", "transaction-rollback", "concurrent-same", "concurrent-distinct"}
    require(phase in mutations | {"bootstrap", "seed", "query", "pagination", "update", "read-update", "delete", "read-delete"}, "Unknown phase")
    require(database.is_file(), "Missing database")
    fixture = json.loads(fixture_path.read_text())
    with sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True) as connection:
        connection.row_factory = sqlite3.Row
        require(connection.execute("PRAGMA integrity_check").fetchone()[0] == "ok", "Integrity failure")
        require(not connection.execute("PRAGMA foreign_key_check").fetchall(), "Foreign key failure")
        tables = {}
        for (name,) in connection.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"):
            quoted = '"' + name.replace('"', '""') + '"'
            tables[name] = [dict(row) for row in connection.execute("SELECT * FROM " + quoted + " ORDER BY 1")]
        roots, constants, schools = (tables[name] for name in ("platform_data", "school_type_data", "school_data"))
        require(len(roots) == 1 and roots[0]["id"] == 1, "Root identity")
        root = roots[0]
        require(root["name"] == ("Transactional Campus" if phase == "transaction-commit" else "Campus Learning Platform"), "Root name")
        require(root["base_url"] == "https://campus.example.com", "Root URL")
        require(root["version"] == (2 if phase == "transaction-commit" else 1), "Root version")
        require(root["create_time"] is not None and root["update_time"] is not None, "Root timestamps")
        require(len(constants) == 2, "Constant population")
        for row, expected in zip(constants, [(1001, "Primary", "PRIMARY", "1"), (1002, "Secondary", "SECONDARY", "2")]):
            require((row["id"], row["name"], row["code"], row["platform"], row["version"]) == (*expected[:3], 1, 1), "Constant identity/value/version")
            value = row["display_order"]
            require(isinstance(value, str) and re.fullmatch(r"-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?", value), "C++ Decimal storage must be exact decimal text")
            require(Decimal(value) == Decimal(expected[3]), "Decimal display order")
        expected = [] if phase == "bootstrap" else fixture["schools"]
        require(len(schools) == len(expected), "School population")
        by_name = {row["name"]: row for row in schools}
        require(len(by_name) == len(expected), "Duplicate School names")
        for item in expected:
            require(item["name"] in by_name, "Missing School fixture")
            row = by_name[item["name"]]
            revised = phase in {"update", "read-update", "delete", "read-delete"} and item["name"] == "Riverside Primary School"
            deleted = phase in {"delete", "read-delete"} and item["name"] == "Hill Secondary School"
            changed = phase in mutations and (item["name"] == "Riverside Primary School" or (phase == "concurrent-distinct" and item["name"] == "North Primary School"))
            require(row["id"] > 0 and row["version"] == (2 if changed or revised else -2 if deleted else 1), "School identity/version")
            capacities = {"transaction-commit": [810], "transaction-rollback": [801], "concurrent-same": [811, 822], "concurrent-distinct": [811] if item["name"] == "Riverside Primary School" else [822]}
            require(row["student_capacity"] in (capacities[phase] if changed else [950 if revised else item["capacity"]]), "School capacity")
            require(row["active"] == int(item["active"]) and row["platform"] == 1, "Active/root assignment")
            require(row["school_type"] == (1001 if item["type"] == "PRIMARY" else 1002), "School type")
            require(row["address"] == fixture["address"] and str(row["established_date"])[:10] == fixture["establishedDate"], "Address/date")
            require(row["create_time"] is not None and row["update_time"] is not None, "School timestamps")
        floors = {row["type_name"]: row["current_level"] for row in tables["teaql_id_space"]}
        require(floors == {"platform": 1, "school_type": 1002, **({"school": 5} if expected else {})}, "Per-entity identity floors")
    digest = hashlib.sha256(json.dumps(tables, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return {"status": "PASS", "phase": phase, "snapshotSha256": digest, "tables": tables}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    parser.add_argument("phase")
    parser.add_argument("fixture", type=Path)
    arguments = parser.parse_args()
    print(json.dumps(inspect(arguments.database, arguments.phase, arguments.fixture), sort_keys=True))
