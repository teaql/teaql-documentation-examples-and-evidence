---
slug: /languages/rust-order-isolation
title: Rust Order Buyer and Tenant Isolation
description: Upgrade the Order model, bind trusted application sessions, scope native reads and audited writes, and diagnose isolation boundaries in Rust.
verification_status: version-sensitive
verified_version: order-isolation-native-sqlite-2026-10-27
authority: retained-isolation-v1.1-model-native-facades-and-source-bound-receipt
owner: rust-runtime-and-documentation-maintainers
update_trigger: tenant-model-session-boundary-scope-predicate-save-contract-or-release-change
---

# Rust Order Isolation

Build a small application facade that permits a buyer to read and edit only their
Orders in their tenant. Start with the [Rust Order tutorial](/docs/languages/rust-order-tutorial)
for Q/E and audited writes, then use this **separate model revision 1.1.0**.
The v1.0 [query recipes](/docs/languages/rust-order-queries) demonstrate business
filters; this chapter explains who is allowed to choose those filters.

This isolation workspace remains **WORKSPACE PASS — RELEASE PENDING**. Generator graph-save/relationship Assist repairs remain **pending deployment**. Earlier School, core Order, and later lifecycle/runtime qualifications keep their original scopes; this tutorial does not reclassify them.

## 1. Upgrade the ownership model {#model-upgrade}

Use the retained [v1.1 model](/examples/order/p2-isolation/model.xml),
[fixture](/examples/order/p2-isolation/fixture.json),
[local discovery manifest](/examples/order/p2-isolation/discovery/manifest.json)
and [evaluation](/examples/order/p2-isolation/discovery/evaluation.json) together.
The model adds `commerce_platform.tenant_key`; an Order belongs to that root through
`customer_order.commerce_platform`, and an item belongs through `order_item.customer_order`.
The model's `TENANT-A` sample value is not an authenticated membership or authorization rule.
Shared OrderStatus constants remain a global catalog.

| Revision | Reader task | Database/example boundary |
| --- | --- | --- |
| v1.0 | Read/edit, export, retained IDs and summaries. | Keep the original examples and receipts unchanged. A buyer predicate alone does not distinguish tenants. |
| v1.1 | Authorized tenant-root + buyer facade. | Use its regenerated application/library and a fresh isolation database, not the v1.0 nine-/ten-order query fixture. |
| v1.2 | Inventory reservation. | Separate stock extension; it is not required for this chapter. |

The recorded local evaluation has 0 errors, one accepted nullable-note warning,
two optional suggestions and no skipped rules. Generation and scoped Assist were
performed locally with explicit runtime pins; their retained repairs remain
qualified. Keep generated domain source unchanged. This walkthrough reuses that
output and does not submit a model or regenerate it.

This is a **fresh-database walkthrough**, not a production migration recipe.
A live upgrade must separately decide how existing Orders map to tenant roots,
how tenant keys are provisioned uniquely, and how authenticated membership is
maintained. Adding the sample field or bootstrapping a schema does not resolve
those data/membership decisions. The facade's exact-one root guard rejects zero
or multiple matches; do not replace it with “take the first”. The source contains
that guard; the receipt uses the normal two-root fixture, not a duplicate-root
migration campaign.

## 2. Establish the trusted context and session seam {#trusted-context}

The application owns the provider, native `UserContext` and facade. Its fixture
registry maps a server-selected session key to `(actor, tenant, buyer)`:

| Fixture key | Actor | Tenant | Buyer | Visible Orders / USD cents |
| --- | --- | --- | --- | --- |
| `a` | ACTOR-A | TENANT-A | BUYER-A | 2 / 7700 |
| `b` | ACTOR-B | TENANT-A | BUYER-B | 2 / 7700 |
| `c` | ACTOR-C | TENANT-B | BUYER-A | 2 / 7700 |
| `d` | ACTOR-D | TENANT-B | BUYER-B | 2 / 7700 |
| `readonly` | ACTOR-READ | TENANT-A | BUYER-A | Same read scope; writes denied. |

Both tenants reuse BUYER-A/BUYER-B, and every scope reuses ORD-SHARED-001/002.
Neither a buyer reference nor an order number is a globally authorized identity.
There are eight Orders and sixteen items; each Order stores 3850 cents and two items.

Existing context/store setup (keep the imports and surrounding runner from the full source):

<!-- order-excerpt: static/examples/order/p2-isolation/native/rust/main.rs -->
```rust
let mut context=service_runtime_from_env().await?;context.set_id_set_store(std::sync::Arc::new(teaql_runtime::InMemoryIdSetStore::default()));
```

Create the service context, install the native store through mutable setup, then pass `&context` into each awaited `handle`. Keep that same context through the cache sequence.

The session tuple remains application-owned data passed through `handle`; these
examples do not set a per-session tenant/actor on the native context. Returned
`actor` metadata and audit-reason text do not prove that a runtime audit principal
was rebound to that actor. Keep actual authentication, native principal/audit
mapping, HTTP status mapping and request-lifetime wiring as explicit service
integration work. The console's `ORDER_SESSION=a` selects a synthetic fixture;
it is not a credential and must not become a public impersonation parameter.

## 3. Validate before any provider access {#request-gate}

Keep the complete validator and its existing trusted registry/session helper:

<!-- order-excerpt: static/examples/order/p2-isolation/native/rust/main.rs -->
```rust
fn validate(token:&str,r:&Json)->Result<u64,&'static str>{
 if session(token).is_none(){return Err("UNAUTHENTICATED")}
 if ["tenant","buyer","actor","permissions","policy","userContext"].iter().any(|k|r.get(k).is_some()){return Err("FORGED_SCOPE")}
 let op=r["op"].as_str().unwrap_or("");let fields=r.as_object().ok_or("INVALID_REQUEST")?;
 if !["list","detail","items","summary","retained","edit-note","edit-item"].contains(&op)||fields.keys().any(|k|!["op","orderId","orderNumber","itemId","limit","patch"].contains(&k.as_str())){return Err("INVALID_REQUEST")}
 let limit=if let Some(n)=r.get("limit"){n.as_u64().ok_or("INVALID_BOUNDS")?}else{2};if !(1..=2).contains(&limit){return Err("INVALID_BOUNDS")}
 for key in ["orderId","itemId"]{if let Some(n)=r.get(key){if n.as_u64().unwrap_or(0)==0{return Err("INVALID_REQUEST")}}}
 if ["detail","items","edit-note","edit-item"].contains(&op)&&r.get("orderId").is_none()&&r["orderNumber"].as_str().is_none(){return Err("INVALID_REQUEST")}
 if ["items","edit-item"].contains(&op)&&r.get("itemId").is_none(){return Err("INVALID_REQUEST")}
 if op.starts_with("edit-"){
  if token=="readonly"{return Err("FORBIDDEN_OPERATION")};let field=if op=="edit-note"{"orderNote"}else{"productName"};let p=r["patch"].as_object().ok_or("FORBIDDEN_FIELD")?;let text=p.get(field).and_then(Json::as_str).ok_or("FORBIDDEN_FIELD")?;
  if p.len()!=1||text.is_empty()||text.len()>80{return Err("FORBIDDEN_FIELD")}
 }else if r.get("patch").is_some(){return Err("FORBIDDEN_FIELD")};Ok(limit)
}
```

The public request contains only `op`, optional identity/business-key selectors,
`limit`, and an operation-specific `patch`. Tenant, buyer, actor, permissions,
policy and `userContext` fields are rejected. Missing/unknown session keys,
unknown filter input and invalid limits are rejected before the facade's first
provider SELECT. The default limit is 2; explicit limits must be integers 1–2,
not null, booleans, strings or fractions.

Only `edit-note` with one `orderNote` string or `edit-item` with one `productName`
string is writable here. Extra patch fields fail as a whole; no partial allowed
field is saved. Keep native length/numeric handling from the validator. The
recorded ASCII patch probes do not establish identical Unicode length semantics
or exhaustive hostile-JSON validation across languages. Add a transport parser
and input-size/schema contract when integrating this facade into a service.

## 4. Resolve the tenant and scope every read {#scoped-reads}

The handler validates first, resolves exactly one tenant root from the trusted
session, and applies **both root and buyer** before reading any Order:

<!-- order-excerpt: static/examples/order/p2-isolation/native/rust/main.rs -->
```rust
let limit=match validate(token,r){Ok(v)=>v,Err(code)=>return Ok(json!({"code":code}))};let(actor,tenant,buyer)=session(token).unwrap();let op=r["op"].as_str().unwrap();
let roots=Q::commerce_platforms().with_tenant_key_is(tenant).limit(2).comment("Resolve tenant from trusted server session").purpose("Bind the authorized Order scope").execute_for_list(context).await?;
if roots.data.len()!=1{return Ok(json!({"code":"INVALID_TRUSTED_SCOPE"}))};let root=E::commerce_platform(&roots.data[0]).get_id().eval().ok_or("Missing root ID")?;
let scoped=||Q::customer_orders().with_commerce_platform_matching(Q::commerce_platforms().with_id_is(root)).with_buyer_reference_is(buyer);
if op=="summary"{let values=scoped().count_as("count").sum_total_minor_as("amount").limit(1).comment("Summarize only authorized Orders").purpose("Enforce tenant and buyer scope on aggregates").execute_for_rows(context).await?;return Ok(json!({"code":"OK","actor":actor,"tenant":tenant,"buyer":buyer,"count":values[0].get("count").and_then(|v|v.try_f64()),"amount":values[0].get("amount").and_then(|v|v.try_f64())}))}
```

This excerpt also shows the provider summary. The same two scope predicates
must reach list, detail, business-key lookup, count/sum, retained-ID requests and
a scalar reload before mutation. Do not load unscoped Orders and filter them in
memory. The initial root lookup uses the trusted tenant key; it is not an unscoped
Order read. Shared status constants are intentionally outside tenant-private data.

Continue within the same handler with bounded reads and parent-owned item resolution:

<!-- order-excerpt: static/examples/order/p2-isolation/native/rust/main.rs -->
```rust
let mut q=scoped().order_by_id_asc();if op!="retained"{q=q.select_order_item_list_with(Q::order_items().order_by_id_asc().limit(3))}
if let Some(id)=r["orderId"].as_u64(){q=q.with_id_is(id)};if let Some(n)=r["orderNumber"].as_str(){q=q.with_order_number_is(n)};if op=="retained"{q=q.optimize_pagination_with_id_set_config("order-isolation-shared",300,20)}
let page=q.limit(limit).comment("Load authorized Orders and bounded owned items").purpose("Apply trusted tenant and buyer predicates before provider access").execute_for_page(context,0,limit).await?;
if ["list","retained"].contains(&op){let mut result=json!({"code":"OK","actor":actor,"tenant":tenant,"buyer":buyer,"rows":page.data.iter().map(|o|row(o,op!="retained")).collect::<Result<Vec<_>,_>>()?,"total":page.total_count});if op=="retained"{result["plan"]=json!(context.id_set_plan())};return Ok(result)}
if page.data.len()!=1{return Ok(json!({"code":"NOT_FOUND"}))};let mut order=page.data[0].clone();let h=order.order_item_list();let items=h.value().ok_or("Missing loaded items")?;if items.data.len()>2{return Ok(json!({"code":"ITEM_LIMIT"}))}
let selected=items.data.iter().find(|i|E::order_item(i).get_id().eval()==r["itemId"].as_u64()).cloned();if ["items","edit-item"].contains(&op)&&selected.is_none(){return Ok(json!({"code":"NOT_FOUND"}))}
```

The normal parent bound is 2. The child request loads **3** as a sentinel for the
supported maximum of **2**: detail/item/edit paths reject `ITEM_LIMIT` if a third
item appears. List output remains bounded to three items per parent; it does not
promise a complete child list for an oversized Order. The receipt's seed has two
items per Order. Retained pages deliberately omit children, so their serializer
must not evaluate an unloaded relation.

For item access, resolve the authorized parent first, then locate the requested
item inside that parent's loaded list. A foreign buyer/tenant Order, missing Order,
foreign-parent item and cross-parent item all return `NOT_FOUND`. This common code
avoids exposing a distinct foreign-ownership result; it is not a timing side-channel
or complete HTTP non-enumeration guarantee.

The tenant relation uses `with_commerce_platform_matching(Q::commerce_platforms().with_id_is(root))`. It is not a casing translation of `filterByCommercePlatform`. The summary returns analytic values read with `get(...).and_then(|v| v.try_f64())`; pages expose `.data` and `.total_count`. Keep the relation handle alive before borrowing its `.value()`. The note uses the native nullable `Value` representation.

### Retained IDs share a namespace, not authority {#retained-scope}

The `cache` phase invokes sessions **a, b, c, a** on one server context with fixed
namespace `order-isolation-shared`, TTL 300 seconds, capacity 20 IDs and page limit 1.
Expected plans are `ID_SET_BUILD`, `ID_SET_BUILD`, `ID_SET_BUILD`, `ID_SET_HIT`.
Each response still has exact total 2 and identities from its own root/buyer.
Typed predicate identity separates the sets; a namespace is not authorization.
Recreating the context on each call would not demonstrate the final HIT.
The TypeScript store is application-owned; other native store behavior and the
.NET condition-key repair retain their existing qualifications.

## 5. Authorize narrowly before an audited write {#authorized-writes}

After the parent/item checks above, the handler permits these two writes:

<!-- order-excerpt: static/examples/order/p2-isolation/native/rust/main.rs -->
```rust
if op=="edit-note"{order.update_order_note(order_workflow_service_core::teaql_core::Value::from(r["patch"]["orderNote"].as_str().unwrap()));order.audit_as(NOTE).save(context).await?;return Ok(json!({"code":"OK","changed":true}))}
if op=="edit-item"{let mut item=selected.unwrap();item.update_product_name(r["patch"]["productName"].as_str().unwrap());item.audit_as(ITEM).save(context).await?;return Ok(json!({"code":"OK","changed":true}))}
```

Keep the scoped complete-state load and the native audited save contract. In
Python, TypeScript, Go and .NET, note edits explicitly reload Order scalars without
the child graph, preventing graph traversal from advancing item versions. Java,
Rust and Swift use the already loaded authorized parent; keep their recorded save
semantics rather than translating one language's reload strategy mechanically.
Item-label edits save only the selected owned item. This is not a generic patch,
status-change or tenant-transfer endpoint.

A successful note write changes only that Order's note, version and update time;
an item-label write changes only that item's label, version and update time.
Other amounts, statuses, identities, rows and relationships remain unchanged in
the retained SQLite snapshots. The read-only actor is denied before provider
access. `FORGED_SCOPE`, `FORBIDDEN_FIELD` and foreign-ID requests never become
writes. Keep the audit reason and underlying provider/save failures distinct from
expected authorization responses.

Validation returns `Result<u64, &str>` and expected denials become `Ok` JSON responses; query/save failures still propagate via `?`. A cloned selected item is saved directly through its own audited operation.

## 6. Follow the existing console flow {#run}

Use the [complete Rust application](/examples/order/p2-isolation/native/rust/main.rs)
and retained built workspace/toolchain from the
[isolation receipt](/examples/order/p2-isolation/evidence/native-sqlite-2026-10-27.json).
This is **not a clean-machine bootstrap**; the fresh site checkout does not include
a portable generated application/dependency bundle. Keep the recorded runtime,
regenerated library, manifest/lock files and installed artifact identity together.

From the site root in that prepared local workspace:

```bash
export ORDER_WORKSPACE="$PWD/artifacts/order-isolation/2026-10-27/rust/rust-app-console"
export ORDER_DATABASE="$(mktemp -d)/isolation.sqlite"
export ORDER_REQUEST="$(mktemp)"
export ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL="sqlite://$ORDER_DATABASE"
cd "$ORDER_WORKSPACE"
run_order_phase() { ../target/debug/order-workflow-service-core-workspace "$1"; }
run_order_phase bootstrap
run_order_phase seed
export ORDER_SESSION=a
printf '%s\n' '{"op":"list"}' > "$ORDER_REQUEST"
run_order_phase request
printf '%s\n' '{"op":"summary"}' > "$ORDER_REQUEST"
run_order_phase request
printf '%s\n' '{"op":"detail","orderNumber":"ORD-SHARED-001"}' > "$ORDER_REQUEST"
run_order_phase request
```

Stop on a native command failure. Read `ORDER_ISOLATION_RESULT`, not only
`ORDER_OK`: expected denials are successful console executions with a response
code. List returns the two scoped Orders, summary count 2/amount 7700, and the
business-key request returns one scoped Order. Run `cache` as one invocation to
observe the four-session sequence; changing `ORDER_SESSION` across separate
processes creates fresh context/store state.

For a denial control, send `{"op":"list","tenant":"TENANT-B"}` under `a`:
expect `FORGED_SCOPE` before provider access. For a note edit, take the numeric ID
from the authorized detail response and send `edit-note` with exactly
`patch: {"orderNote":"Authorized delivery note"}`. Use `readonly` to inspect
`FORBIDDEN_OPERATION` on the same valid write shape. The catalog's `$ownOrder` and
`$foreignTenantItem` are runner substitutions, not literal console IDs. Obtain
fresh IDs from the corresponding local authorized fixture read when exploring
those probes; do not copy IDs between databases.

## Diagnose isolation failures {#troubleshoot}

| Response / symptom | Inspect | Recovery |
| --- | --- | --- |
| `UNAUTHENTICATED` | Missing/unknown server session. | Resolve authenticated membership before calling the facade; never accept a client tuple as the fix. |
| `FORGED_SCOPE` / `INVALID_REQUEST` | Identity/policy fields, undeclared keys or unknown operation/filter. | Send only the business request schema; retain server ownership of scope. |
| `INVALID_TRUSTED_SCOPE` | Tenant-key lookup returned zero or multiple roots. | Repair tenant provisioning/membership and model/database alignment; never select an arbitrary root. |
| `INVALID_BOUNDS` | Native numeric type and 1–2 range. | Use an integer bound; do not coerce null/boolean/string values. |
| `NOT_FOUND` | Both predicates, selected database and authorized parent/item relationship. | Treat missing and foreign identities alike at this facade; do not issue an unscoped diagnostic lookup in the public request. |
| `ITEM_LIMIT` | Detail/edit sentinel load contains more than two children. | Reject the incomplete edit path; design a new bounded complete-load contract before increasing supported data. |
| `FORBIDDEN_OPERATION` / `FORBIDDEN_FIELD` | Read-only session or disallowed/extra patch key. | Use the allowed operation and exact patch schema; do not strip fields silently and perform a partial write. |
| Summary sees 8 Orders or cache leaks identities | Scope predicates absent from aggregate/cache key, wrong runtime artifact or bypassed facade. | Require root + buyer before execution, compare actual IDs and exact count 2, and retain the condition-key qualification. |
| Note edit advances item versions | Wrong model/library or graph-save path. | Keep the recorded scalar reload/save semantics and pending generator repairs; compare unrelated-row snapshots. |

## Read the existing evidence {#evidence}

The [catalog](/examples/order/p2-isolation/scenario-catalog.json) contains 45 request
probes plus the four-step cache sequence. The
[source-bound receipt](/examples/order/p2-isolation/evidence/native-sqlite-2026-10-27.json)
records `runtimes.rust.verification.cases.tenant-isolation`, fresh-process
readback of both allowed edits, provider SQL and 50 independent SQLite checkpoints
per runtime. Guard denials are checked after `ORDER_ISOLATION_BEGIN`, separating
facade SQL from initialization. SQL and full snapshots establish different facts;
a JSON code alone does not prove scope enforcement or absence of writes.

Keep the [execution notes](/examples/order/p2-isolation/execution-notes.json),
[generator patch](/examples/order/p2-isolation/discovery/generator-workspace.patch)
and original published/workspace qualifications. These console SQLite results
establish application-facade enforcement for the named probes. Raw Q/database
access bypassing this facade, production authentication, row-level security,
live authorization changes during a save and distributed caches require their
own concrete integration contract.

Continue with [Rust debugging](/docs/languages/rust/debugging#order-isolation-troubleshooting),
the [API guide](/docs/reference/order-api-usage#isolation-recipes) and
[coverage matrix](/docs/reference/seven-language-doc-coverage#order-isolation).
