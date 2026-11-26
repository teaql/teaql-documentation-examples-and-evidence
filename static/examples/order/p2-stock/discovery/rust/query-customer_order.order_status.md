<!-- ephemeral -->

# Rust Query Field Assist — `customer_order.order_status`

KSML entity: `Customer Order`  
KSML field: `Order Status`  
Type: `Order Status`

| Capability | Generated API |
| --- | --- |
| Select | `select_order_status()`, `select_order_status_with(Q::order_statuses_minimal())` |
| Filter nested request | `with_order_status_matching(request)`, `without_order_status_matching(request)` |
| Presence | `have_order_status()`, `have_no_order_status()` |
| Constant | `with_order_status_is_draft()`, `with_order_status_is_not_draft()` |
| Constant | `with_order_status_is_confirmed()`, `with_order_status_is_not_confirmed()` |
| Constant | `with_order_status_is_cancelled()`, `with_order_status_is_not_cancelled()` |
| Order | `order_by_order_status_id_asc()`, `order_by_order_status_id_desc()` |
| Group | `group_by_order_status()`, `group_by_order_status_as(alias)` |
| Facet | `facet_by_order_status_as(name, request)`, `facet_by_order_status_as_with_options(name, request, include_all_facets)` |
Apply methods before `.purpose(...)`; execution still requires non-empty
`.comment(...)`, `.purpose(...)`, and exactly one context argument.

## Object-reference semantics (ASSIST-RELATION-003)

This is a relationship to `OrderStatus`, stored as
`order_status_id`, **required** in the current model.
Required KSML: `order_status="order_status()"`.
Optional KSML: `order_status="order_status()?"`.
The `?` follows `()`; keep the parentheses so this remains an object relationship.
Do not substitute a bare object name, zero, or an "Unassigned" dummy object.
An ID is only an identity reference; a positive number is not proof of existence.
Never use 0 or a fabricated ID to represent an object or an absent relation.
For writes request `rust-assist-create/customer_order` or
`rust-assist-update/customer_order`: those explain existing-object references,
new objects in the same mutation graph, and the exact nullability contract.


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

Capability: `query`.

- Use generated projection, relation, predicate, sort, and aggregate APIs; never
  concatenate application SQL or silently ignore an unsupported filter.
- Rows, record count, facets, and aggregates must share the same active filter.
- Add negative tests for missing purpose/comment and forbidden dynamic fields.

### Optional per-parent Top-N optimization

- Configure `top_n_probe_parent_threshold(threshold)` on the nested child request before its intent/execution
  stage. Use the field-specific relation Assist for the exact generated selector.
- Give the child a per-parent limit and deterministic ordering with an ID tie-breaker;
  bound the parent query separately. A single-parent detail query is not batch Top-N.
- Server providers default to a window query (`threshold = 0`). A positive threshold
  permits bounded probes only when the already-loaded parent count is at or below it;
  above it, use the window plan. SQLite uses its internal AlwaysProbe policy by default.
- Measure before opting in. Do not infer a threshold from table size or execute COUNT
  or statistics queries to choose a plan. Keep an index on foreign key + sort + ID.
- Inspect selected-plan, parent-count, per-parent-limit and probe-count telemetry.
  Runtime-managed probes are not application-owned N+1 loops; neither strategy changes
  authorization, loaded-state semantics or the required comment/purpose.
