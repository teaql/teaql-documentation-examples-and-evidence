#!/usr/bin/env python3
"""Corruption controls for the independent C++ School advanced projections."""
import argparse
from pathlib import Path
import sqlite3
import tempfile
from check_school_oracle import inspect, require
from check_school_cases import differences, verify


def run(database, phase, fixture):
    inspect(database, phase, fixture)
    statements = [
        ("capacity", "UPDATE school_data SET student_capacity=student_capacity+1 WHERE id=1"),
        ("constant-number", "UPDATE school_type_data SET display_order='1.0000000000000000000000001' WHERE id=1001"),
        ("constant-malformed", "UPDATE school_type_data SET display_order='NaN' WHERE id=1001"),
        ("root-version", "UPDATE platform_data SET version=version+1"),
        ("floor", "UPDATE teaql_id_space SET current_level=0 WHERE type_name='school_type'"),
    ]
    with tempfile.TemporaryDirectory(prefix="teaql-cpp-school-oracle-") as temporary:
        for label, sql in statements:
            path = Path(temporary) / (label + ".sqlite")
            with sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True) as source, sqlite3.connect(path) as destination:
                source.backup(destination)
                # Corrupt only this disposable copy, bypassing its provider UDF
                # so the independent checker must reject the bad stored value.
                destination.create_function("teaql_decimal_valid", 1, lambda value: 1, deterministic=True)
                destination.execute(sql)
            rejected = False
            try:
                inspect(path, phase, fixture)
            except ValueError:
                rejected = True
            require(rejected, "Accepted corruption: " + label)
            print("REJECTED", label)
    require(not differences(533.3333333333334, 1600 / 3), "Equivalent finite average rejected")
    for actual, expected in [(True, 1), (1, True), (float("nan"), 0), ([1], []), ({"a": 1}, {"b": 1}), ("FIRST_PAGE", "CACHE_MISS")]:
        require(differences(actual, expected), "Incorrect case value accepted")
    catalog = {"cases": [{"id": "one", "phase": "query"}]}
    expectations = {"query": {"one": {"n": 1}}}
    record = 'SCHOOL_CASE {"case":"one","value":{"n":1}}\n'
    require(verify("query", record, catalog, expectations)["status"] == "PASS", "Valid record")
    for malformed in ["", record + record, record.replace('"one"', '"other"')]:
        rejected = False
        try:
            verify("query", malformed, catalog, expectations)
        except ValueError:
            rejected = True
        require(rejected, "Invalid record set accepted")
    require(verify("query", record.replace('"n":1', '"n":2'), catalog, expectations)["status"] == "FAIL", "Wrong value accepted")
    print("SCHOOL_CPP_ORACLE_CHECKER_CONTROLS_OK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    parser.add_argument("phase")
    parser.add_argument("fixture", type=Path)
    args = parser.parse_args()
    run(args.database, args.phase, args.fixture)
