#!/usr/bin/env python3
"""Check both masked and ordinary-field controls without changing either DB."""
import argparse
import hashlib
import json
from pathlib import Path
import sqlite3


def check(directory):
    canary = "SYNTHETIC-ADDRESS-CANARY-2026"
    results = {}
    for mode in ("masked", "control"):
        database = directory / f"privacy-{mode}.sqlite"
        log = directory / f"privacy-{mode}.log"
        with sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True) as db:
            rows = db.execute("SELECT address, version FROM school_data").fetchall()
        if rows != [(canary, 1)]:
            raise ValueError(f"{mode}: stored value/version changed")
        text = log.read_text()
        records = [json.loads(line) for line in text.splitlines() if line.strip()]
        fields = [field for event in records if event.get("event") == "audit.event"
                  for field in event.get("fields", []) if field.get("field") == "address"]
        sql = [event for event in records if event.get("event") == "sql.success"]
        sql_contains = any(canary in event.get("sql", "") for event in sql)
        if not fields or not sql:
            raise ValueError(f"{mode}: audit/SQL evidence absent")
        if mode == "masked":
            if canary in text or not all(field["masked"] for field in fields) or sql_contains:
                raise ValueError("Masked value leaked or masking metadata missing")
        elif canary not in text or all(field["masked"] for field in fields) or not sql_contains:
            raise ValueError("Ordinary-field positive control did not expose its test value")
        results[mode] = {
            "status": "PASS", "databaseValuePreserved": True,
            "auditAddressFields": len(fields), "sqlEvents": len(sql),
            "renderedSqlContainsCanary": sql_contains,
            "logSha256": hashlib.sha256(log.read_bytes()).hexdigest(),
        }
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    print(json.dumps(check(parser.parse_args().directory), indent=2))
