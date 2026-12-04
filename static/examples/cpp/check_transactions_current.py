#!/usr/bin/env python3
"""Current strict transaction comparator; retained original stays unchanged.

Re-sort full rows after normalizing only the three independently asserted
changes. This fixes a false rejection when the address changes JSON row order.
"""
import argparse
import json
from pathlib import Path
import sqlite3


def snapshot(path):
    with sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        if [tuple(row) for row in db.execute("PRAGMA integrity_check")] != [("ok",)]:
            raise ValueError("SQLite integrity check failed")
        if list(db.execute("PRAGMA foreign_key_check")):
            raise ValueError("Foreign key check failed")
        tables = [row[0] for row in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
        return {table: sorted([dict(row) for row in db.execute(
            'SELECT * FROM "' + table.replace('"', '""') + '"')],
            key=lambda row: json.dumps(row, sort_keys=True)) for table in tables}


def check(before, after):
    initial, final = snapshot(before), snapshot(after)
    if initial.keys() != final.keys():
        raise ValueError("Transaction changed the table set")
    old = next(row for row in initial["school_data"] if row["id"] == 1)
    new = next(row for row in final["school_data"] if row["id"] == 1)
    if new["address"] != "Committed despite audit delivery failure":
        raise ValueError("Post-commit delivery failure lost the stored edit")
    if new["version"] != old["version"] + 2:
        raise ValueError("Expected exactly two committed version increments")
    if not isinstance(new["update_time"], int) or new["update_time"] < old["update_time"]:
        raise ValueError("Invalid update timestamp")
    # Normalize only the three explicitly asserted changes, then compare every
    # table and remaining field. No other row, bootstrap value or ID may change.
    for field in ("address", "version", "update_time"):
        new[field] = old[field]
    # Normalizing the three verified changes can move a row back to its
    # original canonical position. Compare complete logical rows, independent
    # of their pre-normalization JSON sort order. No field is excluded.
    final = {table: sorted(rows, key=lambda row: json.dumps(row, sort_keys=True))
             for table, rows in final.items()}
    if initial != final:
        raise ValueError("Unexpected persisted change outside the transaction edit")
    return {"status": "PASS", "committedVersionIncrements": 2,
            "unrelatedRowsAndFieldsUnchanged": True,
            "integrityCheck": "ok", "foreignKeyViolations": 0}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    args = parser.parse_args()
    print(json.dumps(check(args.before, args.after), indent=2))
