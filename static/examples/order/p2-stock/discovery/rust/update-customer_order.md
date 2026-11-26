<!-- ephemeral -->

Please help me complete the update (Update/Modify) service business code for the `Customer Order` object.

An entity update is not a partial DTO patch. Load every scalar field before
modification so the checker can validate the complete business state. Do not
load the mutation target with a minimal request or a reduced `select_xxx()`
projection: if you have not seen the complete entity, you must not change it.

To ensure absolute correctness of the API, please refer to and strictly imitate the following **real update code example for `Customer Order`**.

### Standard Update Example (Reference)
Please carefully observe the querying mechanism, the `update_xxx()` property setting methods, and the strictly required `.audit_as()` and `.save()` cascade in the example code:

```rust
use order_workflow_service_core::teaql_core::Entity;
use order_workflow_service_core::{Q, CustomerOrder, TeaqlRuntime, AuditedSave};

pub async fn update_example(
    context: &impl TeaqlRuntime,
    entity_id: u64,
    new_order_number: String,
    new_buyer_reference: String,
    new_currency_code: String,
    new_total_minor: i64,
    new_order_note: String,
    new_create_time: teaql_core::time::Timestamp,
    new_update_time: teaql_core::time::Timestamp,

) -> Result<Option<CustomerOrder>, Box<dyn std::error::Error>>
{
    let Some(mut existing_entity) = Q::customer_orders()
        .with_id_is(entity_id)

        .comment("what: Find entity for modification")
        .purpose("why: Need to update properties")
        .execute_for_one(context)
        .await?
    else { return Ok(None); };

    existing_entity.update_order_number(new_order_number);
    existing_entity.update_buyer_reference(new_buyer_reference);
    existing_entity.update_currency_code(new_currency_code);
    existing_entity.update_total_minor(new_total_minor);
    existing_entity.update_order_note(new_order_note);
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

#### Relation `commerce_platform` → `CommercePlatform`

- Storage field: `commerce_platform_id`.
- Model nullability: **required**.
- Required relation KSML: `commerce_platform="commerce_platform()"`.
- Optional relation KSML: `commerce_platform="commerce_platform()?"`.
  Put `?` after `()`. Keep the parentheses: a bare object name becomes a scalar
  literal, not a nullable reference. Do not use `commerce_platform?()`.
  If the business permits no target yet, use the optional relationship above;
  do not create an "Unassigned" placeholder person to satisfy a required field.
- Existing target: load an authorized target with the exact query Assist, then call
  `new_entity.update_commerce_platform_id(related.id());` (use `existing_entity` for an update).
- New target: construct and populate the target using
  `rust-assist-create/commerce_platform`; it need not be saved separately.
  Include its pending mutations in the same root graph before saving:

```rust
use order_workflow_service_core::LedgerEntity as _;

// related is a real new target entity, with all required fields populated.
// Its identity comes from new_entity(context), never from a literal placeholder.
new_entity.update_commerce_platform_id(related.id());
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
#### Relation `order_status` → `OrderStatus`

- Storage field: `order_status_id`.
- Model nullability: **required**.
- Required relation KSML: `order_status="order_status()"`.
- Optional relation KSML: `order_status="order_status()?"`.
  Put `?` after `()`. Keep the parentheses: a bare object name becomes a scalar
  literal, not a nullable reference. Do not use `order_status?()`.
  If the business permits no target yet, use the optional relationship above;
  do not create an "Unassigned" placeholder person to satisfy a required field.
- This reference is a model constant. Use the generated named constant setters listed in this Assist; do not invent numeric IDs or create a replacement constant.


After any model correction, use the documented generator output root, not the
nested library crate directory: from the project root, generate with
`cargo teaql --input models/ rust-lib-core --output rust-lib-core --cwd .`.
Confirm the application's Cargo.toml dependency resolves to that generated
crate. A generated directory can contain its own lib/ child: do not generate
into an existing lib/ child and accidentally produce lib/lib/. Preserve all
app-owned source and tests while regenerating the domain library.

### Your Task
Please completely imitate the framework, imports, and syntax features of the above code to implement the real update logic for `Customer Order` based on my specific business needs. Please output the Rust source code directly.

**CRITICAL**: We have already generated the correct plural/singular form for the `Q::` method in the example above. Copy its EXACT spelling. Do not replace it with the `_minimal()` form or add a reduced projection for an entity that will be saved.


## Multi-entity graph update: order_item_list

Load the full root and full child entities with the bounded relation selector from query field Assist. Do not reduce projections for entities that will be saved. Access a loaded child using `root.order_item_list().value().unwrap().data[0].clone()`. Modify business fields through generated updaters and attach a non-empty audit reason. For graph-cascade runtimes save the root once through context; Rust uses the explicit transaction capability below. Rust loaded relation views are read-only; saving the parent alone does not save an independently changed child clone. Load both full entities separately, then use `context.execute_in_transaction::<ServiceRuntimeExecutor, _, _>(|transaction| Box::pin(async move { transaction.save_audited(root.audit_as(reason)).await?; transaction.save_audited(child.audit_as(reason)).await?; Ok(()) })).await`. ServiceRuntimeExecutor is exported by the generated SQL runtime. The transaction capability, not the outer context, executes both audited saves. Never substitute several independent root saves for one atomic graph save.

Verify a successful root-and-child commit, then independently advance the child version before saving an older loaded graph. Require an optimistic conflict and check that every earlier graph write rolled back. Keep the competing committed revision; do not implement rollback by compensating writes. Re-read with a fresh process and a read-only database oracle.


## Multi-entity graph update: stock_reservation_list

Load the full root and full child entities with the bounded relation selector from query field Assist. Do not reduce projections for entities that will be saved. Access a loaded child using `root.stock_reservation_list().value().unwrap().data[0].clone()`. Modify business fields through generated updaters and attach a non-empty audit reason. For graph-cascade runtimes save the root once through context; Rust uses the explicit transaction capability below. Rust loaded relation views are read-only; saving the parent alone does not save an independently changed child clone. Load both full entities separately, then use `context.execute_in_transaction::<ServiceRuntimeExecutor, _, _>(|transaction| Box::pin(async move { transaction.save_audited(root.audit_as(reason)).await?; transaction.save_audited(child.audit_as(reason)).await?; Ok(()) })).await`. ServiceRuntimeExecutor is exported by the generated SQL runtime. The transaction capability, not the outer context, executes both audited saves. Never substitute several independent root saves for one atomic graph save.

Verify a successful root-and-child commit, then independently advance the child version before saving an older loaded graph. Require an optimistic conflict and check that every earlier graph write rolled back. Keep the competing committed revision; do not implement rollback by compensating writes. Re-read with a fresh process and a read-only database oracle.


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
