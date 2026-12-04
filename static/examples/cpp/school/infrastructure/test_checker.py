#!/usr/bin/env python3
"""Run corruption controls against a completed C++ consumer database copy."""
import argparse
from pathlib import Path
import shutil
import sqlite3
import tempfile
from check_database import inspect, require


def run(model, database, fixtures):
    inspect(model, database, fixtures)
    statements = ([("capacity", "UPDATE school_data SET student_capacity=student_capacity+1 WHERE id=1"),
                   ("root", "UPDATE platform_data SET version=version+1"),
                   ("floor", "UPDATE teaql_id_space SET current_level=0 WHERE type_name='school_type'")]
                  if model == "school" else
                  [("total", "UPDATE customer_order_data SET total_minor=total_minor+1 WHERE id=1"),
                   ("tombstone", "UPDATE order_item_data SET version=1 WHERE id=2"),
                   ("null", "UPDATE customer_order_data SET order_note='' WHERE id=2")])
    with tempfile.TemporaryDirectory(prefix="teaql-cpp-corruption-") as temporary:
        for label, sql in statements:
            target = Path(temporary) / (label + ".sqlite")
            shutil.copyfile(database, target)
            with sqlite3.connect(target) as connection:
                connection.execute(sql)
            rejected = False
            try:
                inspect(model, target, fixtures)
            except ValueError:
                rejected = True
            require(rejected, "Checker accepted corruption: " + label)
            print("REJECTED", model, label)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", choices=["school", "order"], required=True)
    parser.add_argument("--database", type=Path, required=True)
    parser.add_argument("--fixtures", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    run(args.model, args.database, args.fixtures)
