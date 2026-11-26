<!-- ephemeral -->

Please help me implement safe generated expression access for `Inventory`.

TeaQL expressions preserve three states until evaluation:

- `Value(value)` becomes `Some(value)`.
- `Null` means the field or relation was loaded and is legitimately absent, so
  it becomes `None`.
- `NotLoaded` means the query did not preload required data. This is a coding
  error and `.eval()` intentionally panics with the missing access path.

When a default is required only for loaded Null, the underlying generated API
provides `.or_if_null(value)`, `.or_else_if_null(|| value)`, and
`.or_default_if_null()`. These deliberately preserve the same fail-fast behavior for `NotLoaded`.

The following is complete model-derived Rust source, not pseudocode. Scalar,
forward-relation, and generated reverse-list methods are emitted only when they
exist in the generated `E` facade.

```rust
use order_workflow_service_core::{E, Inventory};
use order_workflow_service_core::CommercePlatform;


pub fn extract_inventory_id(entity: &Inventory) -> Option<u64 > {
    E::inventory(entity).get_id().eval()
}

pub fn extract_inventory_id_or_if_null(entity: &Inventory, fallback: u64) -> u64 {
    E::inventory(entity).get_id().or_if_null(fallback)
}

pub fn extract_inventory_sku_code(entity: &Inventory) -> Option<String > {
    E::inventory(entity).get_sku_code().eval()
}

pub fn extract_inventory_sku_code_or_if_null(entity: &Inventory, fallback: String) -> String {
    E::inventory(entity).get_sku_code().or_if_null(fallback)
}

pub fn extract_inventory_available_quantity(entity: &Inventory) -> Option<i64 > {
    E::inventory(entity).get_available_quantity().eval()
}

pub fn extract_inventory_available_quantity_or_if_null(entity: &Inventory, fallback: i64) -> i64 {
    E::inventory(entity).get_available_quantity().or_if_null(fallback)
}

pub fn extract_inventory_reserved_quantity(entity: &Inventory) -> Option<i64 > {
    E::inventory(entity).get_reserved_quantity().eval()
}

pub fn extract_inventory_reserved_quantity_or_if_null(entity: &Inventory, fallback: i64) -> i64 {
    E::inventory(entity).get_reserved_quantity().or_if_null(fallback)
}

pub fn extract_inventory_warehouse_note(entity: &Inventory) -> Option<String > {
    E::inventory(entity).get_warehouse_note().eval()
}

pub fn extract_inventory_warehouse_note_or_if_null(entity: &Inventory, fallback: String) -> String {
    E::inventory(entity).get_warehouse_note().or_if_null(fallback)
}

pub fn extract_inventory_create_time(entity: &Inventory) -> Option<teaql_core::time::Timestamp > {
    E::inventory(entity).get_create_time().eval()
}

pub fn extract_inventory_create_time_or_if_null(entity: &Inventory, fallback: teaql_core::time::Timestamp) -> teaql_core::time::Timestamp {
    E::inventory(entity).get_create_time().or_if_null(fallback)
}

pub fn extract_inventory_update_time(entity: &Inventory) -> Option<teaql_core::time::Timestamp > {
    E::inventory(entity).get_update_time().eval()
}

pub fn extract_inventory_update_time_or_if_null(entity: &Inventory, fallback: teaql_core::time::Timestamp) -> teaql_core::time::Timestamp {
    E::inventory(entity).get_update_time().or_if_null(fallback)
}

pub fn extract_inventory_version(entity: &Inventory) -> Option<i64 > {
    E::inventory(entity).get_version().eval()
}

pub fn extract_inventory_version_or_if_null(entity: &Inventory, fallback: i64) -> i64 {
    E::inventory(entity).get_version().or_if_null(fallback)
}

pub fn extract_inventory_commerce_platform_id(entity: &Inventory) -> Option<u64 > {
    E::inventory(entity).get_commerce_platform_id().eval()
}

pub fn traverse_inventory_commerce_platform<'a>(entity: &'a Inventory) -> Option<&'a CommercePlatform> {
    E::inventory(entity).get_commerce_platform().eval()
}

pub fn aggregate_inventory_stock_reservation_list_size(entity: &Inventory) -> Option<usize> {
    E::inventory(entity).get_stock_reservation_list().size().eval()
}

pub fn first_inventory_stock_reservation_list_id(entity: &Inventory) -> Option<u64> {
    E::inventory(entity).get_stock_reservation_list().first().get_id().eval()
}

pub fn get_inventory_stock_reservation_list_id(entity: &Inventory, index: usize) -> Option<u64> {
    E::inventory(entity).get_stock_reservation_list().get(index).get_id().eval()
}


```

Use only the generated functions above. Select every traversed field or
relation in the corresponding query. A loaded null/list miss may be handled as
`None`; do not catch or default a NotLoaded panic.
>>


---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact RUST generated and
runtime APIs. Discover APIs through the generated application AGENTS.md and progressive
model-aware Assist. Do not inspect generated domain-library source.

- Do not create plurals by appending `s` or `es`; use the centralized generated plural.
- Human and non-human entities use different generated predicate vocabularies. Preserve
  forms such as “who are active” and “whose email is”; never infer them from English.
- Configure filters, projection, paging, and other query options before `purpose(...)`.
  Comment may appear anywhere in the chain. Purpose enters the executable stage; execution
  requires both values, but comment does not have to immediately precede purpose.
- Every execute/list/stream and every save accepts exactly one context argument:
  `UserContext`. Name that argument `context`, never `runtime`; data services and global
  policy are injected when the context is built. Reserve `runtime` for process-level
  runtime ownership, provider/pool setup, and module assembly.
- Tenant, merchant, identity, permissions, request policy, purpose policy, hard limit,
  and continuous-page cursor policy come only from trusted context, never dynamic JSON or TFP.
- If the required operation is absent after current entity/action and required field
  Assist, stop that path and report MISSING_ASSIST. Do not guess an API or search the
  generated library as a fallback.
- Create each application-owned source file once. After its first compile attempt,
  repair only the smallest block identified by the exact compiler or test diagnostic.
  Preserve unrelated code; do not rewrite the complete file as an error-recovery loop.
- Before a repair that would replace more than 25% of an existing application file,
  stop and report LARGE_REWRITE_REQUEST with the file, exact diagnostic, reason, and
  estimated scope. Initial creation and model-driven regeneration are not repairs.

Capability: `expression`.

- Distinguish a loaded null from a field or relation that was not projected. A
  NotLoaded/coding error must remain visible; do not turn it into an ordinary null.
- Select every traversed relation first and use the generated E/expression API for
  scalar, object, and list traversal. Do not translate Java accessor names by guess.
