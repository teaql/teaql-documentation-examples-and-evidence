"""Independent read-only check of the complete School model's seeded state."""
import argparse
import hashlib
import json
from pathlib import Path
import sqlite3


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check(path):
    path = path.resolve()
    before = hashlib.sha256(path.read_bytes()).hexdigest()
    connection = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)
    try:
        require(connection.execute("PRAGMA integrity_check").fetchone() == ("ok",), "Invalid database")
        require(connection.execute("PRAGMA foreign_key_check").fetchall() == [], "Broken references")
        platform = connection.execute("SELECT id, name, base_url, version FROM platform_data ORDER BY id").fetchall()
        require(platform == [(1, "Campus Learning Platform", "https://campus.example.com", 1)], "Wrong platform seed")
        constants = connection.execute("SELECT platform,id,name,code,display_order,typeof(display_order),version "
                                       "FROM school_type_data ORDER BY id").fetchall()
        require(constants == [(1, 1001, "Primary", "PRIMARY", "1", "text", 1),
                              (1, 1002, "Secondary", "SECONDARY", "2", "text", 1)], "Wrong constants or Decimal storage")
        require(connection.execute("SELECT count(*) FROM school_data").fetchone() == (0,), "Unexpected business row")
    finally:
        connection.close()
    require(hashlib.sha256(path.read_bytes()).hexdigest() == before, "Verification modified the database")
    return {"status": "PASS", "platforms": 1, "school_types": 2, "schools": 0,
            "versions_unchanged": True, "database_sha256": before}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("database", type=Path)
    options = parser.parse_args()
    print(json.dumps(check(options.database), indent=2))
