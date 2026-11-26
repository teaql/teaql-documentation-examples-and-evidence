# Rust Order first-run distribution

Reader instructions: [source/README.md](source/README.md).
Download: `order-rust-first-run.zip`; checksum: `SHA256SUMS`.
The additive [first-run receipt](evidence/first-run-2026-11-14.json) binds the
source archive, original first-flow application, generated library, runner,
lockfile, downloaded crate checksums and SQLite results.

The package uses published TeaQL 5.0.7 and pinned Rust 1.97.1. The later Rust
pagination/advanced Order receipts remain **WORKSPACE PASS — RELEASE PENDING**;
nullable/pagination Assist repairs remain **pending generator deployment**.
School and earlier Order receipts are not replaced or reclassified.

## Reproduce the narrow verification

Use Rustup, a C compiler/linker, Bash, unzip and Python **3.11+** for this
maintenance runner (the optional reader SQLite oracle only needs Python 3).
From the site root:

```bash
python3 static/examples/order/rust-first-run/package.py --check
run_directory="$(mktemp -d)"
unzip -q static/examples/order/rust-first-run/order-rust-first-run.zip -d "$run_directory"
bash "$run_directory/order-rust/order.sh" build > "$run_directory/build.log" 2>&1
python3 static/examples/order/rust-first-run/verify.py \
  "$run_directory/order-rust" "$run_directory/order-rust/.cargo-home" \
  "$run_directory/build.log" "$run_directory/evidence"
```

Before building, confirm `.cargo-home` and `target` do not exist in the extracted
directory. Rustup selects the pinned toolchain; an existing exact-version compiler
may be reused, but do not reuse a Cargo dependency or build cache for an empty-cache
claim. The dated run used an installed `stable` alias whose version was exactly
1.97.1; the public version manifest was reachable. It was not a fresh OS image.

The verification checks source/archive identity, initialization, one read/edit,
new-process readback, the unchanged read-only oracle and two startup guards.
Downloaded `.crate` hashes must match the lockfile; other-target lock entries
not downloaded by this build are reported separately. This is not a new
pagination, cancellation, tenant or stress qualification.

To change packaging, run `package.py` without `--check` and repeat only the
affected verification. Add a new dated receipt; preserve historical failures
and passes. Do not edit generated library files or silently upgrade dependencies.
