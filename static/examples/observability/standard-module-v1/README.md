# Standard OpenTelemetry module example sources

Use the official site's OpenTelemetry Integration guide for the complete reader workflow.
These are handwritten consumer inputs and retained received data, not a generated SDK.

- `model.xml`: complete evaluated School fixture, independent model UUID.
- `masked-model.xml`: separately evaluated/generated field-mask comparison.
- `observe.py`, `observe.go`: actual application-owned files built and executed unchanged.
- `requirements.lock`: Linux Python 3.13 public dependency resolution (telemetry extra).
- `collector.yaml`: OTLP/HTTP and three decoded file-exporter pipelines.
- `inspect_capture.py`: require actual three-signal delivery, span/SQL partners and safe metric labels.
- `check_database.py`: independent read-only seed/Decimal/reference/version checks.
- `capture/`: exact synthetic-demo Collector file output for Python, Go and masked Python services.
- `fresh-python-go-receipt.json`: fourteen Python and three Go native cases, original SDK fingerprints and the preserved first Go build failure.
- `retained-seven-runtime-receipts.json`: safe projection of older committed public receipts, not a new execution.

Replay captured delivery checks without a runtime or monitoring account:

```sh
python3 -B inspect_capture.py --directory capture --service teaql-docs-python-enabled
python3 -B inspect_capture.py --directory capture --service teaql-docs-go-enabled
python3 -B inspect_capture.py --directory capture --service teaql-docs-python-masked \
  --forbid 'Campus Learning Platform' --forbid 'https://campus.example.com'
```

The unmasked model intentionally retains its ordinary business values in diagnostics;
the mask comparison checks declared fields only. No credentials or private feed payloads
are part of these synthetic captures. Keep source SQL/intent classifications explicit.

Python 0.7.0 and Go core v0.7.0 + standard v0.3.1 are the freshly run public packages.
Other current runtimes are source-reviewed; older seven-runtime receipts retain their
versions and dates. C++ and browser/Expo exporters are not qualified here. Collector
0.159.0's exact image digest is in the fresh receipt. Original generated SDK/model/DB/
Assist diagnostics remain retained in the task's local evidence; generated domain
sources were never read for API discovery or edited. First Go build missed a go.sum
entry: the repair was `go mod tidy` in the application, with no assertion changes.
