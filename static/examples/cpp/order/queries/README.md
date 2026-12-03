# Native Order pages, retained IDs and summaries

This application uses the unchanged Order v1.0 model in `../model.xml` and the
original `order/p2-pages` and `order/p2-insights` fixtures/catalogs. Evaluate the
model, generate a C++ console workspace, read its AGENTS/Assist, then include
`queries.cmake` in the application CMake. Keep generated library files unchanged.
Use the published Linux x86_64/Clang23/C++20/libstdc++11/Debug Conan profile and
`TEAQL_RUNTIME_MODE=release`. The selector means installed package, independently
of CMake Debug. Setup creates the ordinary root/constants; business code uses
trusted UserContext, nonempty query intent and audited writes.

The executable accepts `PHASE DATABASE INPUT_JSON`. `seed` requires a fresh
business database and the complete original fixture. Other phases take one
catalog entry, with `kind` added by the verifier:

- `bounded`: offset/limit/buyer; application validates offset >= 0 and size 1..3.
- `export`: mode asc, desc, miss, composite or predicate. One Context/store spans
  the bounded sequence; asc/desc stop on the empty tail within ten pages.
- `retained`: id and offsets from the unchanged insights catalog; the actual
  in-memory store records get/hit/put/invalidate, including real 1.3-second expiry.
- `summary`: buyer, currency and minimum. Provider count/sum/group and all/matched
  status Facets use the same filters, with one child preview per visible parent.

From a checkout of this companion repository, with Node 22 and Python 3.13:

```sh
node static/examples/cpp/order/queries/verify.mjs \
  /absolute/workspace/build/cpp_app_console/teaql_order_queries \
  /absolute/new-order-query-output
```

The verifier runs all 27 original catalog steps in separate processes, preserving
same-process page sequences where required. It uses the original JavaScript
contracts and independent read-only SQL page/summary oracles. The C++ database
checker adds strict physical columns, timestamps, exact Decimal text, versions,
IDs/floors and whole-database immutability checks. The old seven-runtime database
checker expects numeric Decimal cells and fails on native `DECIMAL_TEXT`; that
initial failure remains in the evidence, and the original checker is unchanged.
Eight corrupted copies per fixture are rejected in ordinary and optimized Python.
The synchronous observation adapter is specific to the immediate in-memory store;
it is not an async/remote store adapter or a Redis integration.

Published C++ 0.2.0 completes every native query and produces correct rows/counts,
but the full original gate remains **FAIL 26/27**: the cold nonzero-offset export
reports `OFFSET_FALLBACK:FIRST_PAGE` rather than `OFFSET_FALLBACK:CACHE_MISS`.
The verifier exits 1 and preserves that exact assertion. Do not ignore that exit
or replace the expected plan. With the separately installed source candidate
`a4e98490ce663bd5a47818fc5c35d67002e34e81` (including the earlier cursor observation
correction), the identical final application/SDK/fixtures pass **27/27**. This is
source-qualified execution, not a published runtime package.

See `../../evidence/2026-12-04-order-queries/receipt.json` for exact builds, source
and binary hashes, public/source results, SQL, store events and original failures.
The public paging Assist omits optimization/store setup. The retained
`MISSING_ASSIST.md` and model-aware task-source Assist record the resolution; the
public generator was not deployed. A namespace does not authorize a buyer or
tenant. This v1.0 query fixture proves predicate separation only; trusted tenant
and actor authorization require the separate v1.1 model and isolation consumer.
No old seven-runtime receipt or release-pending label is renewed.
