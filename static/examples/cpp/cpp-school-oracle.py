#!/usr/bin/env python3
"""Run all original School advanced cases with a prebuilt public-package consumer.

Current synchronization wrapper of immutable original runner SHA-256 7c8734e09293d1fb26820d513616af4401d7e4eb8e9fdf91e306f119512e8805.
All original case expectations and physical checks remain unchanged.

This runner does not generate/build or replace dependencies. Complete the locked
consumer setup first. A canonical observation mismatch remains FAIL even when
its rows/counts agree and its cause is a retained release-reference behavior.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import time
# Resolve original immutable checkers both in the website checkout and beside
# a standalone downloaded runner. No emitted domain source is opened.
_cpp_sources = Path(__file__).resolve().parent
if not (_cpp_sources / "check_school_oracle.py").is_file():
    _cpp_sources = _cpp_sources.parent / "static/examples/cpp"
sys.path.insert(0, str(_cpp_sources))
from check_school_oracle import inspect, require
from check_school_cases import verify


def wait_for_ready_versions(barrier, processes, timeout=30):
    """A created file is not a complete ready record: wait for bounded JSON."""
    deadline = time.monotonic() + timeout
    while True:
        require(time.monotonic() < deadline and all(p.poll() is None for p in processes),
                "Workers failed before synchronized read barrier or ready JSON deadline")
        versions = []
        for worker in ["a", "b"]:
            try:
                payload = json.loads((barrier / (worker + ".ready")).read_text())
            except (FileNotFoundError, json.JSONDecodeError):
                break
            require(isinstance(payload, dict) and type(payload.get("observedVersion")) is int,
                    "Invalid worker ready JSON version")
            versions.append(payload["observedVersion"])
        if len(versions) == 2:
            return versions
        time.sleep(0.01)


def run(binary, output, fixtures):
    require(binary.is_file(), "Missing built native consumer")
    require(not output.exists(), "Use a new output directory; retained attempts are not overwritten")
    output.mkdir(parents=True)
    catalog = json.loads((fixtures / "scenario-catalog.json").read_text())
    expected = json.loads((fixtures / "expectations.json").read_text())
    commands, comparisons, checks, active = [], [], [], []
    summary = {"status": "RUNNING", "runnerSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(), "binarySha256": hashlib.sha256(binary.read_bytes()).hexdigest(), "commands": commands, "comparisons": comparisons, "databaseChecks": checks}

    def save():
        (output / "execution.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n")

    def start(name, args, extra=None):
        stdout = (output / (name + ".stdout")).open("wb")
        stderr = (output / (name + ".stderr")).open("wb")
        env = {**os.environ, "TEAQL_LOG_ENDPOINT": str(output / (name + ".runtime.log")), **(extra or {})}
        process = subprocess.Popen(list(map(str, args)), stdout=stdout, stderr=stderr, env=env, start_new_session=True)
        item = {"name": name, "argv": list(map(str, args)), "pid": process.pid}
        state = (process, stdout, stderr, item, time.monotonic())
        active.append(state)
        return state

    def finish(state):
        process, stdout, stderr, item, started = state
        try:
            try:
                code = process.wait(timeout=60)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGTERM)
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    os.killpg(process.pid, signal.SIGKILL)
                    process.wait()
                code = 124
        finally:
            stdout.close()
            stderr.close()
            active.remove(state)
        item.update(exitCode=code, elapsedSeconds=round(time.monotonic() - started, 3))
        commands.append(item)
        save()
        require(code == 0, "Command failed: " + item["name"] + " exit=" + str(code))
        return (output / (item["name"] + ".stdout")).read_text()

    def command(name, args, extra=None):
        return finish(start(name, args, extra))

    def database(name, db, phase):
        value = inspect(db, phase, fixtures / "fixture.json")
        (output / (name + ".snapshot.json")).write_text(json.dumps(value, indent=2) + "\n")
        checks.append({"name": name, "phase": phase, "status": "PASS", "snapshotSha256": value["snapshotSha256"]})
        save()
        return value

    def compare(stage, stdout):
        value = verify(stage, stdout, catalog, expected)
        (output / (stage + ".cases.json")).write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")
        comparisons.append({"stage": stage, "status": value["status"], "passed": sum(row["status"] == "PASS" for row in value["cases"]), "total": len(value["cases"])})
        save()

    def unchanged_except(before, after, changes):
        for table, rows in before["tables"].items():
            require(len(rows) == len(after["tables"][table]), "Unexpected physical population change")
            for old, new in zip(rows, after["tables"][table]):
                allowed = changes.get((table, old.get("id")), set())
                require({key: value for key, value in old.items() if key not in allowed} == {key: value for key, value in new.items() if key not in allowed}, "Unexpected physical field change: " + table)

    try:
        db = output / "advanced.sqlite"
        for phase in ["bootstrap", "seed", "query", "pagination", "update", "read-update", "delete", "read-delete"]:
            text = command(phase, [binary, phase, db])
            snapshot = database(phase, db, phase)
            if phase == "seed":
                baseline = snapshot
            if phase in {"query", "pagination"}:
                require(snapshot["snapshotSha256"] == baseline["snapshotSha256"], "Read query changed physical database")
            if phase not in {"bootstrap", "seed"}:
                compare(phase, text)
        # All physical/case checks must remain effective under optimized Python.
        checker = _cpp_sources / "test_school_oracle.py"
        command("checker-controls", [sys.executable, checker, db, "read-delete", fixtures / "fixture.json"])
        command("checker-controls-optimized", [sys.executable, "-O", checker, db, "read-delete", fixtures / "fixture.json"])
        transaction_records = []
        for case in ["transaction-commit", "transaction-rollback", "concurrent-same", "concurrent-distinct"]:
            case_db = output / (case + ".sqlite")
            command(case + "-seed", [binary, "seed", case_db])
            before = database(case + "-before", case_db, "seed")
            if case.startswith("transaction-"):
                text = command(case, [binary, case, case_db])
                transaction_records.extend(line for line in text.splitlines() if line.startswith("SCHOOL_CASE "))
            else:
                barrier = output / (case + "-barrier")
                barrier.mkdir()
                workers = []
                for worker in ["a", "b"]:
                    target = "North Primary School" if case == "concurrent-distinct" and worker == "b" else "Riverside Primary School"
                    workers.append(start(case + "-" + worker, [binary, "worker", case_db], {"SCHOOL_TARGET": target, "SCHOOL_WORKER": worker, "SCHOOL_BARRIER": str(barrier)}))
                versions = wait_for_ready_versions(barrier, [state[0] for state in workers])
                require(versions == [1, 1], "Workers must both load version 1 before release")
                (barrier / "release").write_text("release\n")
                outcomes = []
                for state in workers:
                    records = [json.loads(line[len("SCHOOL_CASE "):]) for line in finish(state).splitlines() if line.startswith("SCHOOL_CASE ")]
                    require(len(records) == 1 and records[0]["case"] == "worker", "Worker record missing")
                    outcomes.append(records[0]["value"]["outcome"])
                value = {"committed": outcomes.count("committed"), "conflicts": outcomes.count("conflict"), "observedVersions": versions}
                transaction_records.append("SCHOOL_CASE " + json.dumps({"case": case, "value": value}))
            after = database(case + "-after", case_db, case)
            changes = {("school_data", 1): {"student_capacity", "version", "update_time"}}
            if case == "transaction-commit":
                changes[("platform_data", 1)] = {"name", "version", "update_time"}
            if case == "concurrent-distinct":
                changes[("school_data", 2)] = {"student_capacity", "version", "update_time"}
            unchanged_except(before, after, changes)
        transaction_text = "\n".join(transaction_records) + "\n"
        (output / "transaction.stdout").write_text(transaction_text)
        compare("transaction", transaction_text)
        summary["passedCases"] = sum(row["passed"] for row in comparisons)
        summary["totalCases"] = sum(row["total"] for row in comparisons)
        require(summary["totalCases"] == len(catalog["cases"]), "Incomplete original catalog coverage")
        summary["status"] = "PASS" if all(row["status"] == "PASS" for row in comparisons) else "FAIL"
    except Exception as error:
        summary.update(status="FAIL", error=str(error))
    finally:
        for state in list(active):
            process, stdout, stderr, item, started = state
            if process.poll() is None:
                os.killpg(process.pid, signal.SIGTERM)
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    os.killpg(process.pid, signal.SIGKILL)
                    process.wait()
            stdout.close()
            stderr.close()
            commands.append({**item, "exitCode": process.returncode, "cleanup": "terminated and reaped task child"})
        save()
    print(json.dumps({key: value for key, value in summary.items() if key not in {"commands", "comparisons", "databaseChecks"}}, indent=2))
    return 0 if summary["status"] == "PASS" else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--binary", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--fixtures", type=Path, required=True)
    args = parser.parse_args()
    raise SystemExit(run(args.binary.resolve(), args.output.resolve(), args.fixtures.resolve()))
