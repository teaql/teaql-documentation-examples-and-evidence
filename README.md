# TeaQL documentation examples and evidence

Runnable examples and retained verification evidence extracted from the official
TeaQL website. Website articles belong in `teaql/teaql-io-site`; this repository
owns their example source, models, fixtures, download packages and dated receipts.

## Preserved provenance

The initial import is an exact byte copy of the tracked `static/examples/` tree
from the website revision recorded in `examples-manifest.json`. Historical paths
remain `static/examples/...`, so original receipt inputs, hashes and source-origin
checks retain their meaning. Existing qualified/workspace/pending-release results
remain qualified; extraction is not a new native runtime acceptance run.

`docs/`, `sidebars.js` and `scripts/` preserve the committed verification support
and documentation snapshot needed by those checks. They are not a second deployed
website. Documentation changes should be made in the website and checked there
against this immutable source pin; this support snapshot is a retained baseline.

## Contents

- `static/examples/school`: seven-language introductory and advanced scenarios.
- `static/examples/order`: first-run downloads, business flows, paging, insights,
  tenant/actor isolation, stock, faults, lifecycle and finite stress evidence.
- `static/examples/secure-order-editing`: protected document editing example.
- `static/examples/blob-attachments`: governed attachment example.
- `static/examples/context-engineering`: compact retained evidence.
- `static/examples/cpp`: a separate C++ 0.2.0 Linux/SQLite School and Order
  published-package consumer cohort, handwritten applications and independent
  database checks. Its dated basic receipt does not extend the seven-runtime
  receipts or certify the full advanced suites.

The separate [native Order isolation application](static/examples/cpp/order/isolation/README.md)
uses the original v1.1 model, 45 request probes and cache switching. Its
[dated evidence](static/examples/cpp/evidence/2026-12-04-order-isolation/receipt.json)
retains public C++ 0.2.0 FAIL44/46 and clean installed source `2a0565a` PASS46/46,
plus actual actor/root/cache and source-only atomic mutation guard controls.
This does not rewrite the basic or seven-runtime qualification. Source-only
fixes remain separate from published runtime/generator services.

Keep existing per-example README and AGENTS instructions, dependency pins, license
notices and release qualifications. This extraction introduces no new blanket
license over source or dependencies with distinct existing terms.

## Verify retained evidence

Use Node 22 and the lockfile. Install the verification-tool dependencies with
`npm ci`, then run the original guards:

```sh
node scripts/verify-extraction.mjs
npm run check:docs-contracts
npm run check:school-docs
npm run test:school-evidence
npm run check:order-contract
npm run test:order-contract
```

These are source/receipt/contract checks, not a fresh seven-runtime native run.
Use the original example guides and explicit manual workflows for native runs.
Never edit sealed receipts merely to make a new execution or relocation pass.

## Website integration

The website pins an immutable commit plus this manifest's SHA-256. It can restore
these exact files for original source-bound checks, without symlinks or rewritten
receipt hashes. Website builds rewrite example download links to that commit and
exclude this tree from their static output, even when verification sources have
been restored locally. Existing `/examples/` URLs require the supplied server
redirect rule when deploying the new website artifact.

Only update the website source pin after publishing and verifying a new example
revision. Do not use a moving `main` URL in a released document or download.
