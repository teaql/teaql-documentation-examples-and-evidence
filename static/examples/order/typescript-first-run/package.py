"""Build/check the deterministic source-only download; no generation or network."""
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile

root = Path(__file__).resolve().parent
source = root / "source"
files = sorted(p for p in source.rglob("*") if p.is_file())
for path in files:
    if any(part in {"target", ".npm-cache", "node_modules", ".local", "__pycache__", ".git"}
           for part in path.relative_to(source).parts) or path.suffix in {".jar", ".sqlite", ".db"}:
        raise SystemExit(f"Refusing build/cache/database input: {path}")

provenance = json.loads((source / "provenance.json").read_text())
for name, expected in provenance["copiedInputs"].items():
    actual = hashlib.sha256((source / name).read_bytes()).hexdigest()
    if actual != expected:
        raise SystemExit(f"Retained input changed: {name}")

buffer = io.BytesIO()
manifest = {}
with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for path in files:
        name = path.relative_to(source).as_posix()
        data = path.read_bytes()
        manifest[name] = hashlib.sha256(data).hexdigest()
        entry = zipfile.ZipInfo("order-typescript/" + name, date_time=(2026, 11, 15, 0, 0, 0))
        entry.compress_type = zipfile.ZIP_DEFLATED
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, data)

zip_data = buffer.getvalue()
outputs = {
    "order-typescript-first-run.zip": zip_data,
    "source-sha256.json": (json.dumps(manifest, indent=2, sort_keys=True) + "\n").encode(),
    "SHA256SUMS": (hashlib.sha256(zip_data).hexdigest() + "  order-typescript-first-run.zip\n").encode(),
}
for name, data in outputs.items():
    destination = root / name
    if "--check" in sys.argv:
        if not destination.exists() or destination.read_bytes() != data:
            raise SystemExit(f"Package is stale: {name}; run python3 {__file__}")
    else:
        destination.write_bytes(data)
print(f"TypeScript Order source package: {len(files)} files, {len(zip_data)} bytes; retained inputs unchanged.")
