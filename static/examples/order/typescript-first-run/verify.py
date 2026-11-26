"""Replay only the documented first flow and read-only DB checks after a build.

Usage: python3 verify.py WORKSPACE NPM_CACHE BUILD_LOG OUTPUT_DIRECTORY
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
import base64

root = Path(__file__).resolve().parent
workspace, cache, build_log, output = [Path(v).resolve() for v in sys.argv[1:]]
output.mkdir(parents=True, exist_ok=True)
database = output / "orders.sqlite"
if database.exists():
    raise SystemExit("Use a new output directory; existing databases are never removed.")
digest = lambda data: hashlib.sha256(data).hexdigest()
manifest = json.loads((root / "source-sha256.json").read_text())
with zipfile.ZipFile(root / "order-typescript-first-run.zip") as archive:
    for name, expected in manifest.items():
        assert digest((workspace / name).read_bytes()) == expected, name
        assert digest(archive.read("order-typescript/" + name)) == expected, name
build_text = build_log.read_text()
assert "ORDER_BUILD_OK" in build_text, "Locked install and TypeScript check must succeed"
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

lock = json.loads((workspace / "package-lock.json").read_text())
packages = {}
for name, entry in lock["packages"].items():
    if not name:
        continue
    assert not entry.get("link") and entry["resolved"].startswith("https://registry.npmjs.org/"), name
    algorithm, encoded = entry["integrity"].split("-", 1)
    assert algorithm == "sha512", name
    checksum = base64.b64decode(encoded).hex()
    archive = cache / "_cacache/content-v2/sha512" / checksum[:2] / checksum[2:4] / checksum[4:]
    assert archive.is_file(), name
    assert hashlib.sha512(archive.read_bytes()).hexdigest() == checksum, name
    installed = workspace / name
    assert installed.is_dir() and not installed.is_symlink(), name
    metadata = json.loads((installed / "package.json").read_text())
    assert metadata["version"] == entry["version"], name
    packages[name] = {"version": entry["version"], "resolved": entry["resolved"],
                      "integrity": entry["integrity"], "archiveSha256": digest(archive.read_bytes())}
resolution = json.loads(run("runtime-resolution", ["node", "-e", 
    "const fs=require('fs');const p=JSON.parse(fs.readFileSync('node_modules/teaql-ts/package.json','utf8'));console.log(JSON.stringify({name:p.name,version:p.version,entries:Object.fromEntries(['teaql-ts','teaql-ts/sql/core','teaql-ts/sql/sqlite'].map(k=>[k,require.resolve(k)])),nodeAbi:process.versions.modules,platform:process.platform,arch:process.arch}));"]))
assert resolution["name"] == "@teaql/teaql" and resolution["version"] == "0.3.1"
for name, value in resolution["entries"].items():
    file = Path(value).resolve()
    assert (workspace / "node_modules/teaql-ts").resolve() in file.parents, value
    resolution["entries"][name] = {"path": str(file.relative_to(workspace)), "sha256": digest(file.read_bytes())}
addon = workspace / "node_modules/better-sqlite3/build/Release/better_sqlite3.node"
assert addon.is_file()
prebuilds = {p.name: digest(p.read_bytes()) for p in (cache / "_prebuilds").glob("*") if p.is_file()}
versions = {name: run(name, args).strip() for name, args in
            [("node-version", ["node", "--version"]), ("npm-version", ["npm", "--version"])]}
assert versions["node-version"] == "v22.23.4"
receipt = {
    "schemaVersion": 1, "status": "PASS", "verifiedAt": datetime.now(timezone.utc).isoformat(),
    "scope": "TypeScript Order v1.0 source-package build and first read/edit/readback on native SQLite only",
    "runtime": "0.3.1", "qualification": "published-runtime",
    "preservedQualification": "TypeScript later deletion readback/pagination/advanced Order: WORKSPACE PASS — RELEASE PENDING; nullable generator repair: pending generator deployment",
    "historicalReceipt": "/examples/order/evidence/native-sqlite-2026-10-27.json",
    "noOnlineGenerationOrAssist": True,
    "verificationRunnerSha256": digest(Path(__file__).read_bytes()),
    "packagerSha256": digest((root / "package.py").read_bytes()),
    "archiveSha256": digest((root / "order-typescript-first-run.zip").read_bytes()),
    "sourceFiles": manifest,
    "build": {"command": "bash order.sh build (PATH selects Node 22.23.4 and bundled npm)",
              "initiallyEmptyCache": "confirmed by operator at build launch; extracted package had no node_modules or .npm-cache",
              "settings": "package npmrc-user/npmrc-global; explicit public registry and package-local npm cache",
              "registry": "https://registry.npmjs.org/",
              "lockfileSha256": digest((workspace / "package-lock.json").read_bytes()),
              "logSha256": digest(build_log.read_bytes()), "lockedInstall": True,
              "toolchain": versions},
    "runtimeResolution": resolution,
    "runtimePackages": {"node_modules/teaql-ts": packages["node_modules/teaql-ts"]},
    "resolvedPackages": packages,
    "nativeAddon": {"path": str(addon.relative_to(workspace)), "sha256": digest(addon.read_bytes()),
                    "prebuildCache": prebuilds, "nodeAbi": resolution["nodeAbi"]},
    "commands": commands, "reports": reports,
    "databaseChecks": {"seed": seed, "edited": edited},
    "guards": {"existingDatabaseInitRefusedWithoutChange": True, "missingDatabaseReadRefusedWithoutCreation": True},
    "limitations": ["Local empty-cache/source-package verification, not a fresh OS image or a public-site download check.",
                    "No new deletion, pagination, fault, cancellation, stress, tenant, browser/TFP or latest-runtime qualification."]
}
(output / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
print("PASS: source package, first read/edit, independent SQLite oracle and startup guards; receipt.json written.")
