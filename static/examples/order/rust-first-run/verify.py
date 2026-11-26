"""Replay only the documented first flow and read-only DB checks after a build.

Usage: python3 verify.py WORKSPACE CARGO_CACHE BUILD_LOG OUTPUT_DIRECTORY
The build must use order.sh and an initially empty cache. This runner records
that precondition as operator-supplied evidence, not as something it can infer
from an already populated cache. The receipt does not replace historical suites.
"""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from datetime import datetime, timezone
import zipfile
import tomllib

root = Path(__file__).resolve().parent
workspace, cache, build_log, output = [Path(v).resolve() for v in sys.argv[1:]]
output.mkdir(parents=True, exist_ok=True)
database = output / "orders.sqlite"
if database.exists():
    raise SystemExit("Use a new output directory; existing databases are never removed.")
digest = lambda data: hashlib.sha256(data).hexdigest()
manifest = json.loads((root / "source-sha256.json").read_text())
with zipfile.ZipFile(root / "order-rust-first-run.zip") as archive:
    for name, expected in manifest.items():
        assert digest((workspace / name).read_bytes()) == expected, name
        assert digest(archive.read("order-rust/" + name)) == expected, name
build_text = build_log.read_text()
assert "Finished `dev` profile" in build_text, "Cargo build must succeed"
assert "could not compile" not in build_text
env = {**os.environ, "ORDER_DATABASE": str(database)}
commands = []

def run(label, args, expected=0, environment=env):
    result = subprocess.run(args, cwd=workspace, env=environment, text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    data = result.stdout.encode()
    (output / f"{label}.log").write_bytes(data)
    commands.append({"label": label, "command": args, "exitCode": result.returncode,
                     "outputSha256": digest(data)})
    assert (result.returncode == 0) if expected == 0 else (result.returncode != 0), result.stdout
    return result.stdout

def oracle(phase):
    return json.loads(run(f"database-{phase}", [sys.executable, "check_database.py",
                           str(database), phase, "fixture.json"]))

run("init", ["bash", "order.sh", "init"])
seed = oracle("seed")
before = digest(database.read_bytes())
run("init-existing", ["bash", "order.sh", "init"], expected=1)
assert digest(database.read_bytes()) == before, "Repeated init changed the database"
missing = output / "missing.sqlite"
run("read-missing", ["bash", "order.sh", "read"], expected=1,
    environment={**env, "ORDER_DATABASE": str(missing)})
assert not missing.exists(), "Read silently created a database"

reports = {}
for command, phase in [("read", "draft-graph"), ("edit", "draft-edit"), ("verify", "restart-readback")]:
    text = run(command, ["bash", "order.sh", command])
    assert f"ORDER_OK phase={phase}" in text
    reports[command] = [line for line in text.splitlines() if line.startswith("ORDER_CASE")]
    assert reports[command], text
edited = oracle("edited")
assert next(o for o in seed["orders"] if o["order_number"] == "ORD-2026-1001")["total_minor"] == 3850
assert next(o for o in edited["orders"] if o["order_number"] == "ORD-2026-1001")["total_minor"] == 5100

lock = tomllib.loads((workspace / "rust-app-console/Cargo.lock").read_text())
packages = {}
not_downloaded = []
for package in lock["package"]:
    if "source" not in package:
        assert package["name"] in {"order-workflow-service-core", "order-workflow-service-core-workspace"}
        continue
    assert package["source"] == "registry+https://github.com/rust-lang/crates.io-index", package
    name = f"{package['name']}-{package['version']}.crate"
    matches = list((cache / "registry/cache").glob("*/" + name))
    if not matches:
        not_downloaded.append(name)  # Conditional/other-target lock entries.
        continue
    assert len(matches) == 1, name
    actual = digest(matches[0].read_bytes())
    assert actual == package["checksum"], name
    packages[name] = actual
runtime = {k: v for k, v in packages.items() if k.startswith("teaql-")}
assert len(runtime) == 6 and all(k.endswith("-5.0.7.crate") for k in runtime), runtime
versions = {name: run(name, command).strip() for name, command in
            [("rustc-version", ["rustc", "--version", "--verbose"]), ("cargo-version", ["cargo", "--version"])]}
assert versions["rustc-version"].startswith("rustc 1.97.1 ")
receipt = {
    "schemaVersion": 1, "status": "PASS", "verifiedAt": datetime.now(timezone.utc).isoformat(),
    "scope": "Rust Order v1.0 source-package build and first read/edit/readback on native SQLite only",
    "runtime": "5.0.7", "qualification": "published-runtime",
    "preservedQualification": "Rust later pagination/advanced Order: WORKSPACE PASS — RELEASE PENDING; nullable/pagination Assist: pending generator deployment",
    "historicalReceipt": "/examples/order/evidence/native-sqlite-2026-10-27.json",
    "noOnlineGenerationOrAssist": True,
    "verificationRunnerSha256": digest(Path(__file__).read_bytes()),
    "packagerSha256": digest((root / "package.py").read_bytes()),
    "archiveSha256": digest((root / "order-rust-first-run.zip").read_bytes()),
    "sourceFiles": manifest,
    "build": {"command": ("RUSTUP_TOOLCHAIN=" + os.environ["RUSTUP_TOOLCHAIN"] + " " if os.environ.get("RUSTUP_TOOLCHAIN") else "") + "bash order.sh build",
              "initiallyEmptyCache": "confirmed by operator at build launch; package-local .cargo-home and target did not exist",
              "toolchainSelection": "RUSTUP_TOOLCHAIN override when set, otherwise rust-toolchain.toml; exact rustc 1.97.1 checked.",
              "toolchainOverride": os.environ.get("RUSTUP_TOOLCHAIN"),
              "repositories": ["https://index.crates.io/", "https://static.crates.io/"],
              "lockfileSha256": digest((workspace / "rust-app-console/Cargo.lock").read_bytes()),
              "logSha256": digest(build_log.read_bytes()), "locked": True,
              "toolchain": versions,
              "executableSha256": digest((workspace / "target/debug/order-workflow-service-core-workspace").read_bytes())},
    "runtimePackages": runtime, "resolvedPackages": packages,
    "lockedPackagesNotDownloadedForThisTarget": not_downloaded,
    "commands": commands, "reports": reports,
    "databaseChecks": {"seed": seed, "edited": edited},
    "guards": {"existingDatabaseInitRefusedWithoutChange": True, "missingDatabaseReadRefusedWithoutCreation": True},
    "limitations": ["Local empty-cache/source-package verification, not a fresh OS image or a public-site download check.",
                    "No new fault, cancellation, stress, tenant, framework or latest-runtime qualification."]
}
(output / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
print("PASS: source package, first read/edit, independent SQLite oracle and startup guards; receipt.json written.")
