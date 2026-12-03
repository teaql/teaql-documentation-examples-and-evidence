using https://api.teaql.io/latest/services

# TeaQL Model-Aware Services

Evaluate one KSML semantic model, generate language-native libraries and runnable workspaces, then discover the generated API progressively through Assist.

## Start here

```bash
# 1. Evaluate the model before generation
cargo teaql evaluate --input models/

# 2. Inspect inferred business semantics without generating code
cargo teaql inference --input models/

# 3. Generate one library or runnable workspace
cargo teaql rust-lib-core --input models/ --output build/
cargo teaql rust-app-console --input models/ --output build/

# 4. Discover an entity API, then request field-level help only when needed
cargo teaql rust-assist-query/order --input models/
cargo teaql rust-assist-query/order.total_amount --input models/
```

## Generation targets

| Language | CLI key | Domain library | Runnable workspaces |
| --- | --- | --- | --- |
| Java | `java` | `java-lib-core` | `java-app-console`, `java-web-micronaut`, `java-web-quarkus`, `java-web-spring-boot` |
| Rust | `rust` | `rust-lib-core` | `rust-app-console`, `rust-web-axum`, `rust-web-topcoat` |
| TypeScript | `typescript` | `typescript-lib-core` | `typescript-app-console`, `typescript-app-expo`, `typescript-web-hono`, `typescript-web-vite` |
| Go | `golang` | `golang-lib-core` | `golang-app-console`, `golang-web-gin` |
| Swift | `swift` | `swift-lib-core` | `swift-app-console`, `swift-workspace` |
| .NET | `dotnet` | `dotnet-lib-core` | `dotnet-app-console`, `dotnet-web-aspnet` |
| Python | `python` | `python-lib-core` | `python-app-console`, `python-web-fastapi` |
| C++ | `cpp` | `cpp-lib-core` | `cpp-app-console` |

The server generates C++ source from KSML. The generated C++ workspace targets SQLite. C++ Assist serves the same guides as the generated library's `ASSIST.md` and supports `stream`.

## Progressive model-aware Assist

Use the exact CLI key from the table; display names are not command tokens.

```text
cargo teaql <language-key>-assist-<action>/<entity> --input <model>
cargo teaql <language-key>-assist-query/<entity>.<field> --input <model>
```

Available actions: `query`, `list-page`, `write`, `expression`, `ensure-schema`, `debug`, `i18n`, `runtime-custom`, and `tool-api`.

Use `<language-key>-assist-write/<entity>` for creation, updates, and soft deletion.

Start with entity-level Assist. Request field-level query help only for the field being used; this keeps AI context small and avoids guessed generated APIs.

## Stable semantic identity (V1)

A model package may opt in with `.teaql/semantic-ids.json`. Evaluate, generate and Assist are read-only consumers. Identity allocation and lifecycle changes are explicit:

| Endpoint | Operation |
| --- | --- |
| `POST /semantic-identity/initialize` | Allocate IDs for a multipart KSML package |
| `POST /semantic-identity/reconcile` | Allocate IDs for newly added model elements |
| `POST /semantic-identity/rename` | Preserve an ID while changing its current path |
| `POST /semantic-identity/delete` | Reserve an ID as a tombstone |
| `POST /semantic-identity/restore` | Explicitly reactivate a tombstone |

Rename, delete and restore require `expectedRevision`; revision conflicts fail closed. Generated archives retain the validated sidecar as `teaql/semantic-ids.json`.

## Model and support targets

| Target | Purpose |
| --- | --- |
| `evaluate` | Validate the KSML model and return actionable findings before generation |
| `inference` | Report inferred Aggregate Roots, business methods, numeric semantics and unresolved findings without generating code |
| `agent` | Generate model-aware agent instructions |
| `doc` | Generate data-design documentation |
| `evaluation` | Generate evaluation metrics or scripts |
| `mergemodel` | Merge model artifacts |
| `rust-lib-inference` | Experimental: generate accepted Rust business semantics from governed inference artifacts |
| `inference-constraint-candidates` | Experimental: render one bounded CEL candidate prompt per deterministic ConstraintSlot |
| `inference-check-constraint-candidates` | Experimental: check untrusted CEL candidates and emit bounded repair work without granting execution authority |
| `inference-accepted-constraints` | Experimental: validate separately governed candidates and emit executable CEL constraints plus acceptance evidence |

## Service metadata

- API version: `1.1.0`
- Deployed component versions: `cargo teaql version`
- This catalog: `cargo teaql services`

