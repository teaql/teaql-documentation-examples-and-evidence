#!/usr/bin/env python3
"""Compare native SCHOOL_CASE records with the unchanged shared School oracle."""
import argparse
import json
import math
from pathlib import Path


def require(value, message):
    if not value:
        raise ValueError(message)


def differences(actual, expected, path="$"):
    if isinstance(expected, bool):
        return [] if type(actual) is bool and actual == expected else [path]
    if isinstance(expected, (int, float)):
        return [] if type(actual) in (int, float) and math.isfinite(actual) and math.isclose(actual, expected, rel_tol=1e-12, abs_tol=1e-9) else [path]
    if isinstance(expected, dict):
        if not isinstance(actual, dict) or set(actual) != set(expected):
            return [path + ":object-keys"]
        return [error for key in expected for error in differences(actual[key], expected[key], path + "." + key)]
    if isinstance(expected, list):
        if not isinstance(actual, list) or len(actual) != len(expected):
            return [path + ":array-length"]
        return [error for index, (a, e) in enumerate(zip(actual, expected)) for error in differences(a, e, f"{path}[{index}]")]
    return [] if type(actual) is type(expected) and actual == expected else [path]


def verify(stage, stdout, catalog, expectations):
    cases = catalog["cases"]
    selected = [case for case in cases if (case.get("stage") == "pagination" if stage == "pagination" else case["phase"] == stage and case.get("stage") != "pagination")]
    require(selected, "No catalog cases for stage")
    phase = "query" if stage == "pagination" else stage
    expected = {case["id"]: expectations[phase][case["id"]] for case in selected}
    observed = {}
    for line in stdout.splitlines():
        if line.startswith("SCHOOL_CASE "):
            record = json.loads(line[len("SCHOOL_CASE "):])
            require(set(record) == {"case", "value"}, "Unexpected case record shape")
            require(record["case"] not in observed, "Duplicate native case")
            observed[record["case"]] = record["value"]
    require(set(observed) == set(expected), "Missing or unexpected native cases: " + str(set(observed) ^ set(expected)))
    results = []
    for name, value in expected.items():
        errors = differences(observed[name], value)
        results.append({"case": name, "status": "FAIL" if errors else "PASS", "differences": errors, "actual": observed[name], "expected": value})
    return {"status": "PASS" if all(row["status"] == "PASS" for row in results) else "FAIL", "stage": stage, "cases": results}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage")
    parser.add_argument("stdout", type=Path)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("expectations", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    result = verify(args.stage, args.stdout.read_text(), json.loads(args.catalog.read_text()), json.loads(args.expectations.read_text()))
    text = json.dumps(result, indent=2, ensure_ascii=False) + "\n"
    if args.output:
        args.output.write_text(text)
    print(text, end="")
    raise SystemExit(0 if result["status"] == "PASS" else 1)
