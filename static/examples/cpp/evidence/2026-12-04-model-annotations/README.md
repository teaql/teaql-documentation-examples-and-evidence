# Complete School annotation observations

These are model interpretation probes against public generator build
`20261203.115143`, using cargo-teaql `2.0.14`. All eleven complete models were
saved before client verification, stamped before evaluation/generation and
evaluated from their Markdown diagnostics. Ten zero-error models generated
actual 13-file SDKs. The invalid constant identifier failed evaluation with
`KSML-CONSTANT-001`; generation was not attempted.

Compare complete SDK byte hashes in `sdk-identities.json`. UI hints,
`no_sample_data`, legacy hard/soft encryption annotations and an invalid audit
length alone produce the ordinary baseline bytes. The invalid length combined
with a mask list produces the same SDK as the mask list alone. A concrete length
of 4 changes metadata with or without a mask list. These observations establish
generation effects, not UI or encryption support, and add no native business
execution qualification. Use the separately retained native privacy and model
regeneration receipts for their actual runtime paths.

`source-guard/` contains a separately committed, undeployed producer correction:
unsupported legacy encryption annotations now fail before C++ emission. It does
not implement encrypted-field storage or the protected-field/reveal protocol.
The initial red tests, first incomplete root guard, final five-test guard and
333 passing C++ regressions are retained, together with the offline dependency
preparation failure. `reconstructed-original-rejection-test.java` is explicitly a
reconstruction of the original four-test form; the original failing XML/logs are
actual captures. Source tests are distinct from public service observations.

Commands use the recorded task-local paths; the complete models and their exact
commands/stdout/stderr are retained per case. Generate a fresh output directory
with `cargo teaql --input <case-model-directory> --endpoint-prefix
https://api.teaql.io/latest/ cpp-lib-core --output <fresh-library>` only after
model provenance stamping and a successful evaluation. Do not infer current
service behavior from this dated receipt. No generated SDK was edited or read
for API discovery. No service or runtime package was published.
