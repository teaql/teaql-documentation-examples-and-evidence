<!-- ephemeral -->

Please help me complete the creation (Create) service business code for the `Stock Reservation` object.

To ensure absolute correctness of the API, please refer to and strictly imitate the following **real creation code example for `Stock Reservation`**.

### Standard Creation Example (Reference)
Please carefully observe the initialization of the object, the `update_xxx()` property setting methods, and the strictly required `.audit_as()` and `.save()` cascade in the example code.

```rust
use order_workflow_service_core::teaql_core::Entity;
use order_workflow_service_core::{Q, StockReservation, TeaqlRuntime, AuditedSave};

pub async fn create_example(
    context: &impl TeaqlRuntime,
) -> Result<StockReservation, Box<dyn std::error::Error>> {
    // 1. Initialize the new entity
    let mut new_entity = Q::stock_reservations()
        .comment("what: Initialize a new entity instance")
        .purpose("why: Create a new entity instance")
        .new_entity(context);

    // 2. Set property values (replace dummy data with actual inputs)
    // Relation commerce_platform: required; use a real related object's identity.
    // Optional KSML (when business permits absence): commerce_platform="commerce_platform()?".
    // new_entity.update_commerce_platform_id(related.id());
    // Relation inventory: required; use a real related object's identity.
    // Optional KSML (when business permits absence): inventory="inventory()?".
    // new_entity.update_inventory_id(related.id());
    // Relation customer_order: required; use a real related object's identity.
    // Optional KSML (when business permits absence): customer_order="customer_order()?".
    // new_entity.update_customer_order_id(related.id());
    // new_entity.update_request_key(/* input data */);
    // new_entity.update_buyer_reference(/* input data */);
    // new_entity.update_quantity(/* input data */);
    // new_entity.update_create_time(/* input data */);
    // new_entity.update_update_time(/* input data */);
    // new_entity.update_order_number(/* input data */);
    // new_entity.update_sku_code(/* input data */);


    // 3. CRITICAL: Security audit constraints must be attached before calling save()!
    let persisted = new_entity
        .audit_as("Why this create operation was executed (audit record)")
        .save(context).await?;

    Ok(persisted)
}
```

### When this new entity belongs to an existing mutation graph

This is optional. If the operation must save a new child and a loaded parent as
one graph, first set the child's **modeled parent-reference ID** using the
`update_xxx_id(...)` method listed above. Load the parent with its full
non-minimal `Q` request. Then explicitly join the child's pending mutation
intent to the parent before one audited parent save:

```rust
use order_workflow_service_core::LedgerEntity as _;

parent.include_pending_mutations_from(&new_entity)?;
let persisted_parent = parent.audit_as("business reason: save the graph")
    .save(context).await?;
```

`include_pending_mutations_from` is the exact public runtime contract. It
does not query, save, or create a context-owned ledger. Do not save the child
separately, clone entities to compose them, or guess the parent's query and
the child's relationship setter. If either exact generated API is absent
from Assist, report `MISSING_ASSIST` for that path.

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
#### Relation `inventory` → `Inventory`

- Storage field: `inventory_id`.
- Model nullability: **required**.
- Required relation KSML: `inventory="inventory()"`.
- Optional relation KSML: `inventory="inventory()?"`.
  Put `?` after `()`. Keep the parentheses: a bare object name becomes a scalar
  literal, not a nullable reference. Do not use `inventory?()`.
  If the business permits no target yet, use the optional relationship above;
  do not create an "Unassigned" placeholder person to satisfy a required field.
- Existing target: load an authorized target with the exact query Assist, then call
  `new_entity.update_inventory_id(related.id());` (use `existing_entity` for an update).
- New target: construct and populate the target using
  `rust-assist-create/inventory`; it need not be saved separately.
  Include its pending mutations in the same root graph before saving:

```rust
use order_workflow_service_core::LedgerEntity as _;

// related is a real new target entity, with all required fields populated.
// Its identity comes from new_entity(context), never from a literal placeholder.
new_entity.update_inventory_id(related.id());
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
Please completely imitate the framework, imports, and syntax features of the above code to implement the real creation logic for `Stock Reservation` based on my specific business needs. Please output the Rust source code directly.

**CRITICAL**: We have already generated the correct plural/singular form for the `Q::` methods in the example above (e.g. `Q::stock_reservations_minimal()`). Do NOT try to guess or invent a plural form yourself. You MUST copy the EXACT spelling of the `Q::` method from the example.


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

Capability: `create`.

- Validate and allow-list writable business fields; never mass-assign dynamic JSON.
- Create through the generated request/entity API, attach a non-empty audit reason,
  save with the same UserContext, and return the runtime's native save result.
- Add a negative test proving a missing audit reason cannot write.
