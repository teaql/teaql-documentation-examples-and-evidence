# TypeScript Order first-run distribution

Reader instructions: [source/README.md](source/README.md).
Download: `order-typescript-first-run.zip`; checksum: `SHA256SUMS`.
The additive [first-run receipt](evidence/first-run-2026-11-15.json) binds the
archive, original console, generated library, manifests/lockfile, npm archive
integrities, runtime resolution, native addon and read-only SQLite results.

The package pins Node 22.23.4 and published `@teaql/teaql` 0.3.1 under its retained
`teaql-ts` alias. Later deletion readback/pagination/advanced Order receipts remain
**WORKSPACE PASS — RELEASE PENDING**; nullable generator repair remains
**pending generator deployment**. School, Java, Rust and other existing receipts
are not replaced or reclassified. Node SQLite is not browser/TFP evidence.

## Reproduce the narrow verification

Use the pinned Node and bundled npm on PATH, Bash, unzip and Python 3. From the
site root:

```bash
python3 static/examples/order/typescript-first-run/package.py --check
run_directory="$(mktemp -d)"
unzip -q static/examples/order/typescript-first-run/order-typescript-first-run.zip -d "$run_directory"
bash "$run_directory/order-typescript/order.sh" build > "$run_directory/build.log" 2>&1
python3 static/examples/order/typescript-first-run/verify.py \
  "$run_directory/order-typescript" "$run_directory/order-typescript/.npm-cache" \
  "$run_directory/build.log" "$run_directory/evidence"
```

Confirm node_modules and the npm cache do not exist before building. Explicit npm
settings isolate the package from personal/global registry settings. The recorded
macOS ARM64 run downloaded and checksum-verified the official Node archive in a
temporary directory; the native addon installer downloaded a compatible prebuild.
It was not a fresh OS image or a multi-platform installation campaign.

The runner checks source/archive identity, initialization, first read/edit,
new-process readback, the unchanged SQLite oracle and two startup guards. npm
cache archive SHA-512 values must match the lockfile, installed package versions
must match, and runtime entry points must resolve inside this package's
node_modules rather than a workspace symlink. The native addon hash/ABI are
recorded separately. Cache emptiness is an operator-confirmed launch precondition,
not something inferred afterward.

After a packaging change, rebuild with `package.py`, repeat the affected checks,
and add a new dated receipt. Preserve old failures/passes and release markers.
Do not hand-edit generated library files or silently upgrade dependencies.
