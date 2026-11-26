<!-- ephemeral -->

Please help me complete the update (Update/Modify) service business code for the `Order Item` object.

An entity update is not a partial DTO patch. Load every scalar field before
modification so the checker can validate the complete business state. Do not
load the mutation target with a minimal request or a reduced `select_xxx()`
projection: if you have not seen the complete entity, you must not change it.

To ensure absolute correctness of the API, please refer to and strictly imitate the following **real update code example for `Order Item`**.

### Standard Update Example (Reference)
Please carefully observe the querying mechanism, the `update_xxx()` property setting methods, and the strictly required `.audit_as()` and `.save()` cascade in the example code:

```rust
use order_workflow_service_core::teaql_core::Entity;
use order_workflow_service_core::{Q, OrderItem, TeaqlRuntime, AuditedSave};

pub async fn update_example(
    context: &impl TeaqlRuntime,
    entity_id: u64,
    new_sku_code: String,
    new_product_name: String,
    new_quantity: i64,
    new_unit_price_minor: i64,
    new_line_total_minor: i64,
    new_create_time: teaql_core::time::Timestamp,
    new_update_time: teaql_core::time::Timestamp,

) -> Result<Option<OrderItem>, Box<dyn std::error::Error>>
{
    let Some(mut existing_entity) = Q::order_items()
        .with_id_is(entity_id)

        .comment("what: Find entity for modification")
        .purpose("why: Need to update properties")
        .execute_for_one(context)
        .await?
    else { return Ok(None); };

    existing_entity.update_sku_code(new_sku_code);
    existing_entity.update_product_name(new_product_name);
    existing_entity.update_quantity(new_quantity);
    existing_entity.update_unit_price_minor(new_unit_price_minor);
    existing_entity.update_line_total_minor(new_line_total_minor);
    existing_entity.update_create_time(new_create_time);
    existing_entity.update_update_time(new_update_time);


    let persisted = existing_entity
        .audit_as("business reason: update authorized fields")
        .save(context).await?;

    Ok(Some(persisted))
}
```

### Adding a newly created child to this entity's save graph

Only when the business operation needs one graph save: load this entity with
the full non-minimal request above, create the child with its own exact
`rust-assist-create/[child]` API, and set the child's modeled parent-reference
ID before composing. The generated library re-exports the public trait:

```rust
use order_workflow_service_core::LedgerEntity as _;

existing_entity.include_pending_mutations_from(&new_child)?;
let persisted = existing_entity.audit_as("business reason: save the graph")
    .save(context).await?;
```

This only includes pending mutations. It does not load relations, issue SQL,
or save automatically. Never join independent operations through
`UserContext`, clone before save, or invent a relationship setter; request
the child Assist and report `MISSING_ASSIST` if the exact operation is absent.

### Object-reference contract (ASSIST-RELATION-003)

A relation is an object reference, not an arbitrary numeric property. A positive
ID alone does not prove the target exists. Never use 0, a random ID, a guessed
constant ID, or an unrelated object's ID as a placeholder. Do not replace a
modeled relation with a scalar *_id field or disable database constraints to
make a save succeed.

#### Relation `customer_order` → `CustomerOrder`

- Storage field: `customer_order_id`.
- Model nullability: **required**.
- Required relation KSML: `customer_order="customer_order()"`.
- Optional relation KSML: `customer_order="customer_order()?"`.
  Put `?` after `()`. Keep the parentheses: a bare object name becomes a scalar
  literal, not a nullable reference. Do not use `customer_order?()`.
  If the business permits no target yet, use the optional relationship above;
  do not create an "Unassigned" placeholder person to satisfy a required field.
- Existing target: load an authorized target with the exact query Assist, then call
  `new_entity.update_customer_order_id(related.id());` (use `existing_entity` for an update).
- New target: construct and populate the target using
  `rust-assist-create/customer_order`; it need not be saved separately.
  Include its pending mutations in the same root graph before saving:

```rust
use order_workflow_service_core::LedgerEntity as _;

// related is a real new target entity, with all required fields populated.
// Its identity comes from new_entity(context), never from a literal placeholder.
new_entity.update_customer_order_id(related.id());
new_entity.include_pending_mutations_from(&related)?;
// After filling all other required fields, save the root once with audit_as(...).
```

  The mutation ledger merges the new target's writes, orders inserts by modeled
  dependencies, and binds allocated identities. Merely setting an ID does not
  include or create the referenced object. Keep the related entity in the graph;
  do not clone it or rely on an implicit context-wide ledger.
- This relation must be supplied when creating the entity. If the business
  workflow needs an initially unassigned state, change this relation to optional
  in KSML, evaluate to zero errors, then regenerate the actual dependency before
  compiling. Do not satisfy a required relation with a dummy object or ID.


After any model correction, use the documented generator output root, not the
nested library crate directory: from the project root, generate with
`cargo teaql --input models/ rust-lib-core --output rust-lib-core --cwd .`.
Confirm the application's Cargo.toml dependency resolves to that generated
crate. A generated directory can contain its own lib/ child: do not generate
into an existing lib/ child and accidentally produce lib/lib/. Preserve all
app-owned source and tests while regenerating the domain library.

### Your Task
Please completely imitate the framework, imports, and syntax features of the above code to implement the real update logic for `Order Item` based on my specific business needs. Please output the Rust source code directly.

**CRITICAL**: We have already generated the correct plural/singular form for the `Q::` method in the example above. Copy its EXACT spelling. Do not replace it with the `_minimal()` form or add a reduced projection for an entity that will be saved.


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

Capability: `update`.

- Load the tenant-scoped current entity first so its original version participates
  in optimistic locking; do not reconstruct versioned state from untrusted JSON.
- Allow-list writable fields, attach the generated audit-reason API, and save with
  the same UserContext. Add a stale-version rejection test.
