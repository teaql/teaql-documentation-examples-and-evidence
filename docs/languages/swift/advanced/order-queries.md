---
slug: /languages/swift-order-queries
title: Swift Order Export, Retained Pages and Summaries
description: Sequential Order export, retained-ID page jumps and provider summaries in Swift, with native plans, result shapes and troubleshooting.
verification_status: version-sensitive
verified_version: order-p2-insights-native-sqlite-2026-10-27
authority: retained-order-pagination-insights-applications-and-source-bound-receipts
owner: swift-runtime-and-documentation-maintainers
update_trigger: paging-store-observation-aggregate-result-or-release-qualification-change
---

# Swift Order Queries

Choose a query strategy for the reader's task: export the complete matching
identity set in sequence, jump between pages of a retained ID set, or calculate
counts and money for the whole filtered set. Work through the
[Swift first Order tutorial](/docs/languages/swift-order-tutorial) for setup
and typed Q/E reads; use the [mutation recipes](/docs/languages/swift-order-mutations)
when changing an Order.

These native SQLite recipes use **published Swift 0.3.1**. The retained-ID invalidation adapter remains application-owned, and existing generator deployment marks remain scoped. Other runtimes’ lifecycle/soak **RELEASE PENDING** qualifications are unchanged; Apple UI/browser integration is separate.

For the selection tradeoffs, read [keyset vs offset pagination, exact counts and
random access](/docs/core/core-concepts/pagination) before choosing an optimizer.

## Prepare the right data and context {#prepare}

All three recipes use the evaluated **Order v1.0 model**, the
[complete native application](/examples/order/p2-insights/native/swift/main.swift)
and the retained built workspace/toolchain recorded in the
[17-case core receipt](/examples/order/p2-insights/evidence/native-sqlite-2026-10-27.json).
They are not a clean-machine bootstrap. The file includes startup, imports, store instrumentation, row conversion,
numeric helpers and reporting. These are application helpers; keep them when
adapting the excerpts, which are complete functions or fragments within that
application.

| Recipe | Fixture and fresh database | What matches |
| --- | --- | --- |
| Consecutive export | [Nine Orders / 27 items](/examples/order/p2-pages/fixture.json) | Eight `BUYER-EXPORT` Orders; one buyer control. All are USD/DRAFT. The export request filters buyer, not currency. |
| Retained IDs and summaries | [Ten Orders / 30 items](/examples/order/p2-insights/fixture.json) | Eight export-buyer USD Orders, one buyer control and one export-buyer EUR control; three statuses are represented. |

The introductory three-order edit fixture has different business keys and totals.
Do not seed a new fixture into an already seeded database or expect nine-fixture
counts from the ten-fixture export query. Keep the absolute fixture/database path
and model revision visible while diagnosing a count mismatch.

| Reader task | Native strategy | Lifetime |
| --- | --- | --- |
| Export consecutive pages | ID ordering plus continuous-page optimization. | Reuse one trusted context and sequence namespace inside the export. |
| Jump backward/forward | Total/ID ordering plus retained-ID optimization. | Reuse the context and installed store through that jump sequence. |
| Summary cards / status buckets | Provider COUNT/SUM/GROUP BY plus Facets. | Apply the identical buyer, currency and minimum-total predicate to every request. |

A namespace is not tenant authorization. These v1.0 buyer filters are business
predicates; protected access needs the separate trusted isolation model/policy.
The native examples seed via generated audited writes, then their query handlers
leave Orders/items, versions, relations and timestamps unchanged.

## 1. Export consecutive pages {#export}

Use a single-ID sort for the seekable path, page size **3**, namespace
`order-export-` plus the mode, and the example's explicit **300-second** TTL.
The optimization selects a provider plan; it does not serialize CSV or create a
file. This console returns bounded JSON page reports. In a larger application,
choose the output sink and page budget separately from the query optimization.

<!-- order-excerpt: static/examples/order/p2-insights/native/swift/main.swift -->
```swift
func exportPages(_ context:UserContext) async throws -> [String:Any] {
    let mode=try required(ProcessInfo.processInfo.environment["ORDER_EXPORT_MODE"]),complete:Bool
    complete=mode=="asc" || mode=="desc";try require(["asc","desc","miss","composite","predicate"].contains(mode),"Unknown export mode")
    var pages:[[String:Any]]=[];var fallback=0,seek=0;var ended=false;print("ORDER_PAGES_BEGIN")
    for index in 0..<(complete ? 10 : 2) {
        let offset=(index+(mode=="miss" ? 1 : 0))*3,buyer=mode=="predicate" && index==1 ? "BUYER-CONTROL" : "BUYER-EXPORT"
        var query=Q.customerOrders().withBuyerReferenceIs(buyer)
        if mode=="composite" {query=query.orderByTotalMinorAscending().orderByIdAscending()}
        else if mode=="desc" {query=query.orderByIdDescending()} else {query=query.orderByIdAscending()}
        print("ORDER_EXPORT_PAGE \(index)")
        let page=try await query.offset(offset).limit(3).optimizeForContinuousPageFetch(namespace:"order-export-"+mode,ttlSeconds:300).count()
            .comment("Export Order pages").purpose("Export complete bounded Order identities through one trusted context").executeForList(context)
        let plan=await context.continuousPageObservation().plan
        if plan=="CURSOR_SEEK" {seek+=1} else if plan.hasPrefix("OFFSET_FALLBACK:") {fallback+=1}
        pages.append(try ["offset":offset,"buyer":buyer,"rows":pageRows(Array(page),false),"total":required(page.totalCount),"plan":plan])
        if complete && page.isEmpty {ended=true;break}
    }
    try require(!complete || ended,"Export page budget exhausted");return ["mode":mode,"pages":pages,"fallbackCount":fallback,"seekCount":seek]
}

func worker(_ context: UserContext) async throws {
    let env=ProcessInfo.processInfo.environment
    let name=try required(env["ORDER_WORKER"]), target=try required(env["ORDER_TARGET"]), note=try required(env["ORDER_NOTE"])
    let rows=try await Q.customerOrders().withOrderNumberIs(target).limit(2)
        .comment("Load complete Order before write barrier").purpose("Retain original version for concurrent note update").executeForList(context)
    try require(rows.count == 1,"Expected one worker order"); var order=rows[0]
    var result: [String:Any] = try ["worker":name,"target":target,"note":note,"pid":ProcessInfo.processInfo.processIdentifier,
        "observedVersion":required(E.customerOrder(order).version().eval()),"observedNote":nullable(E.customerOrder(order).orderNote().eval())]
    let barrier=URL(fileURLWithPath:try required(env["ORDER_BARRIER"]))
    // Publish readiness only after the full JSON has been written and closed.
    // The parent may read immediately when the .ready path first appears.
    let ready=barrier.appendingPathComponent(name+".ready")
    let temporary=barrier.appendingPathComponent(name+".ready.tmp")
    try JSONSerialization.data(withJSONObject:result).write(to:temporary)
    try require(rename(temporary.path,ready.path)==0,"Cannot publish worker readiness")
    let release=barrier.appendingPathComponent(try required(env["ORDER_RELEASE"])).path
    let deadline=Date().addingTimeInterval(45)
    while !FileManager.default.fileExists(atPath:release) {
        try require(Date()<deadline,"Worker barrier timeout");try await Task.sleep(nanoseconds:10_000_000)
    }
    order.updateOrderNote(note);var outcome="committed",reason=""
    do { _ = try await order.auditAs("Revise Order note with optimistic version").save(context) }
    catch { outcome="conflict";reason=String(describing:error) }
    result["outcome"]=outcome;result["conflictReason"]=reason
    print("ORDER_WORKER "+String(decoding:try JSONSerialization.data(withJSONObject:result,options:[.sortedKeys]),as:UTF8.self))
}

// Swift's store protocol exposes obtain only. This adapter owns explicit per-key
// invalidation while delegating retention, TTL and construction to native stores.
```

For complete `asc`/`desc` export, the same context is reused inside the bounded
loop. It stops on an empty page; ten pages is this fixture's upper safety budget,
and exhausting it without an empty tail fails rather than silently returning a
truncated export. The other modes run two diagnostic pages deliberately. The report
keeps all pages for the small fixture; it is not an unbounded-memory export design.

### Read the plan and the exact total

| Offset / ascending sequence | Row count | Exact matching total | Native plan |
| --- | --- | --- | --- |
| 0 | 3 | 8 | `OFFSET_FALLBACK:FIRST_PAGE` |
| 3 | 3 | 8 | `CURSOR_SEEK` |
| 6 | 2 | 8 | `CURSOR_SEEK` |
| 9 | 0 | 8 | `OFFSET_FALLBACK:CACHE_MISS` |

The total remains **8**, including the empty tail. The cursor boundary narrows
the row fetch, not the matching-set count. The retained evidence contains an
actual provider COUNT on every exported page; `count()` is not a free cached total
promise. A tail cache miss is the recorded fallback behavior, not a failed export.
Read this language's observation immediately after the request: `await context.continuousPageObservation()` (its `plan`).
The SmartList exact-count carrier is `page.totalCount`.

| `ORDER_EXPORT_MODE` | How to interpret it |
| --- | --- |
| `asc` / `desc` | All eight matching identities once, in forward/reverse ID order; 3, 3, 2, 0 rows. |
| `miss` | Start a new sequence at offset 3: CACHE_MISS, then CURSOR_SEEK at 6. |
| `composite` | Total then ID ordering: retain the native offset-fallback explanation instead of claiming an ID seek. |
| `predicate` | Change to the control buyer at offset 3 in the same context: CACHE_MISS, zero rows, exact total 1. |

The recorded Swift composite-sort plans are: `OFFSET_FALLBACK:UNSUPPORTED_QUERY_SHAPE` on both composite-sort pages.
Starting another process resets this in-memory sequence. The retained restart
control starts at the first page again; the old namespace alone does not restore
a process-local cursor. Fixed-data completeness is established here; the recipe
does not establish a snapshot-consistent export during concurrent writes or test
continuous-cursor expiry just because a TTL parameter is present.

### Run the existing export

From the site root with the retained built workspace present:

```bash
export ORDER_WORKSPACE="$PWD/artifacts/order/2026-10-27/swift/swift-app-console"
export ORDER_FIXTURE="$PWD/static/examples/order/p2-pages/fixture.json"
export ORDER_INSIGHTS_FIXTURE="$PWD/static/examples/order/p2-insights/fixture.json"
export ORDER_DATABASE="$(mktemp -d)/export.sqlite"
cd "$ORDER_WORKSPACE"
run_order_phase() { ./.build/debug/TeaQLConsole "$1"; }
run_order_phase bootstrap
run_order_phase seed
export ORDER_EXPORT_MODE=asc
run_order_phase pages-export
```

Stop on a native command failure. Inspect the `ORDER_CASE` report for
`pages-export`: page rows, totals and native plans all matter. Change the export
mode and invoke that phase again to inspect another sequence; each process gets
a new context and starts the selected sequence independently.

## 2. Retain IDs for random page jumps {#retained-ids}

This sequence filters `BUYER-EXPORT` **and USD**, sorts by total then ID and uses
page size 3, explicit TTL **300 seconds** and capacity **20 IDs** in the normal
branch. Capacity limits identities per matching set, not the visible page size
or number of cache keys. A build retains the **complete ordered matching identity set**, not just
the requested page. Nonempty hits fetch rows by those retained identities.

First install or pass the existing store:

<!-- order-excerpt: static/examples/order/p2-insights/native/swift/main.swift -->
```swift
let provider = try SQLiteDataService(path: required(ProcessInfo.processInfo.environment["ORDER_DATABASE"]))
var runtime = TeaQLRuntime(); try runtime.install(GeneratedRuntimeModule.module)
let retainedStore=ObservedIds()
let context = UserContext(runtime: runtime, actor: "order-example", trustedTenant: "order-example",
    queryExecutor: provider, mutationExecutor: provider, requestPolicy: RequestPolicy { $0 },idSetStore:retainedStore)
```

The `ObservedIds` actor delegates retention and TTL to a native `InMemoryIdSetStore` per observed key. The public store protocol exposes `obtain`; it has no explicit invalidate method. The application adapter’s `invalidateLast()` removes its delegate for the actual key. Pass that actor as `idSetStore:` when constructing `UserContext`; await its operations and do not invent `context.invalidate(...)`.

Then the existing loop executes this request, with its current mode, offset and
buyer already selected. The mode selects TTL/capacity 300/20 normally, 1/20
for expiry or 300/4 for overflow:

<!-- order-excerpt: static/examples/order/p2-insights/native/swift/main.swift -->
```swift
let page=try await Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs("USD").orderByTotalMinorAscending().orderByIdAscending()
    .offset(offset).limit(3).optimizePaginationWithIdSet(namespace:"order-retained-"+mode,ttlSeconds:mode=="expiry" ? 1 : 300,maxIds:mode=="overflow" ? 4 : 20).count()
    .comment("Read retained Order IDs").purpose("Verify random jumps and retained-set lifecycle").executeForList(context)
```

Observe the native plan/count through `await context.idSetPaginationObservation()` (its `plan` and `count`). That observation and the
actual store events explain whether a set was built, hit or bypassed; the namespace
string or repeated SQL text alone does not establish a cache hit.

| Mode / offsets | Expected plan sequence | Interpretation |
| --- | --- | --- |
| `jumps`: 6, 0, 3, 9, 0 | BUILD, HIT, HIT, HIT, HIT | Total 8, including the empty offset-9 tail; the first request may start in the middle. |
| `empty`: 0, 3 | BUILD, HIT | Retain an empty matching set, total 0. An empty hit may need no row SQL; an absent IN query is not itself a missing hit. |
| `overflow`: 3, 0 | FALLBACK_LIMIT_EXCEEDED twice | Capacity 4 observes lower bound **5**, retains no partial set, and gets exact total **8** from provider COUNT. |
| `isolation`: 0, 0, 3 | BUILD, BUILD, HIT | Buyer changes create a separate one-ID set; returning to the original predicate reuses its set. This tests predicate identity, not tenant authorization. |
| `expiry`: 0, 3 | BUILD, BUILD | The helper uses a one-second TTL and actually waits about 1.3 seconds before reusing the same query key. |
| `invalidate`: 0, 3, 6 | BUILD, HIT, BUILD | Invalidate the actual observed key between the second and third requests. |

The full native names are `ID_SET_BUILD`, `ID_SET_HIT` and
`ID_SET_FALLBACK_LIMIT_EXCEEDED`. `observedCount=5` in the overflow branch is a
lower bound from the bounded identity scan, not the page's exact matching total or
a complete retained set. Inspect the language-specific exact-count carrier above.
Expiry/invalidation rebuild the **same matching query**; do not demonstrate a
rebuild by silently changing the namespace instead.

Retained membership is not a transactional snapshot of every row value. These
reads run over an unchanged fixture; the evidence does not define behavior for
simultaneous inserts, deletes, reordering, distributed stores or cross-process
retention. Do not advertise those guarantees based on the in-memory example.

### Run the retained-ID sequence on its own data

Continue in the prepared application directory. Switch to a **new database** and
the absolute insights-fixture path saved by the export setup:

```bash
export ORDER_DATABASE="$(mktemp -d)/insights.sqlite"
export ORDER_FIXTURE="$ORDER_INSIGHTS_FIXTURE"
run_order_phase bootstrap
run_order_phase seed
export ORDER_RETAINED_MODE=jumps
run_order_phase insights-retained
```

The report is `insights-retained`, with `pages` and `events`. Set another
`ORDER_RETAINED_MODE` and invoke the same phase to inspect the corresponding
read-only sequence. Each invocation owns a new context/store; the expiry and
invalidation actions occur **within** that invocation, not across separate shell
commands. Keep the store helper when adapting this source; copying only its Q
request does not reproduce these lifecycle observations.

## 3. Summarize the same filtered Order set {#summaries}

Use the ten-order insights database. The application repeats **buyer, currency
and minimum total** on each grouped/overall aggregate and on each Facet request
that also supplies the visible parent page.

Grouped provider results:

<!-- order-excerpt: static/examples/order/p2-insights/native/swift/main.swift -->
```swift
let groups=try await Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
    .groupByOrderStatus().countAs("count").sumTotalMinorAs("totalMinor").limit(4)
    .comment("Summarize filtered Order amounts by status").purpose("Compute same-currency Order summaries in the provider").executeForRows(context)
```

Separate overall aggregate:

<!-- order-excerpt: static/examples/order/p2-insights/native/swift/main.swift -->
```swift
let summary=try await Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
    .countAs("count").sumTotalMinorAs("totalMinor").limit(1)
    .comment("Summarize the complete filtered Order set").purpose("Compare exact counts and money independent of page size").executeForRows(context)
```

The provider performs the SUM and GROUP BY. The application only converts fields
for the shared report; it does not sum the visible page to invent a grand total.
Money in these fixtures remains integer minor units, with one selected currency.

`executeForRows(context)` supplies analytic `TeaQLRecord` values. The native group key is **`orderStatus`**, mapped to `statusId` in the report. `aggregateNumber` reads `.decimalValue` and converts for display. The overall sum maps optional `.decimalValue` to JSON null for an empty set. The typed Order page/facet and analytic records have different carriers; the report explicitly converts SmartList to Array for its helper.

### Facets and bounded row previews

The existing loop runs this Facet request with all-status buckets and then
with matched-only buckets:

<!-- order-excerpt: static/examples/order/p2-insights/native/swift/main.swift -->
```swift
let page=try await Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
    .facetByOrderStatusAs("statuses",Q.orderStatusesWithMinimalFields().selectCode().countCustomerOrdersAs("count").limit(4),includeAllFacets:all)
    .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(1)).orderByIdAscending().limit(3).count()
    .comment("Read Order status buckets and bounded item previews").purpose("Keep rows facets and counts on the same filtered set").executeForList(context)
```

This request returns at most **three Orders**, with **one item preview per parent**.
The overall count/sum and status buckets describe the whole filtered set. In the
all-USD case the visible page has three Orders (stored parent totals sum to 13100),
while the complete matching set has **eight Orders totaling 35350 cents**. Neither
a page sum nor a sum of Notebook previews is the matching-set amount.

| Buyer / currency / minimum | Grouped status totals (count, cents) | Overall aggregate |
| --- | --- | --- |
| Export / USD / 0 | DRAFT (3, 11850), CONFIRMED (2, 10400), CANCELLED (3, 13100) | Count **8**, sum **35350**. |
| Export / USD / 5000 | CONFIRMED (2, 10400), CANCELLED (1, 5200); no DRAFT group row. | Count **3**, sum **15600**. |
| Control / USD / 0 | CONFIRMED (1, 3950). | Count **1**, sum **3950**. |
| Export / EUR / 0 | DRAFT (1, 3950). | Count **1**, sum **3950 euro cents**, not USD. |
| Missing buyer / USD / 0 | Empty grouped result. | One overall row: count **0**, sum **null**. |

For minimum 5000, all-status Facets retain `DRAFT:0`, while matched-only Facets
omit DRAFT. For a missing buyer, all three all-status buckets are zero,
matched-only buckets and the parent page are empty. Preserve provider NULL for
an empty SUM; replacing it with zero is an explicit presentation decision, not
this recorded aggregate result. An empty grouped list and a one-row zero-count
summary are different successful result shapes.

### Read the summary report

The retained-ID recipe already prepared the insights database; these calls only
read it:

```bash
export ORDER_SUMMARY_BUYER=BUYER-EXPORT
export ORDER_SUMMARY_CURRENCY=USD
export ORDER_SUMMARY_MINIMUM=0
run_order_phase insights-summary
export ORDER_SUMMARY_MINIMUM=5000
run_order_phase insights-summary
```

For the other table rows, change all three inputs deliberately: use
`BUYER-CONTROL`, `BUYER-MISSING`, or currency `EUR` as appropriate, resetting the
minimum to 0. The helper accepts console inputs; a service must validate its
currency/amount/scope inputs before building the request. Do not merge USD and
EUR amounts or expect a three-row UI limit to change the full-set summary.

## Diagnose plans and result shapes {#troubleshoot}

| Symptom | Inspect first | Recovery / correct interpretation |
| --- | --- | --- |
| Nine export-buyer rows rather than eight | Which fixture was seeded, and whether the export request filters currency. | Use the nine-order export fixture for this recipe; the ten-order fixture adds an export-buyer EUR control. |
| Every page looks like a fresh first page | Actual offset, same-context lifetime and the native observation immediately after that request. | Keep one sequence context; a new process starts a new in-memory sequence. Preserve the recorded workspace runtime when diagnosing observation differences. |
| Offset 9 falls back or returns no rows | Page rows versus exact total. | The export tail's CACHE_MISS and total 8 are expected. A retained-ID empty tail can still be a HIT. |
| Repeated BUILD after changing mode | Namespace, context/store recreation and query predicate. | Demonstrate reuse within the same sequence; separate processes/modes deliberately create fresh state. |
| `observedCount=5`, `total=8` | Capacity-4 overflow, native fallback and provider COUNT. | Keep the lower bound and exact total distinct; do not cache a partial set or return 5 as the total. |
| Hit returns another buyer's IDs | Typed predicate key and exact runtime/source/package identity. | Use the qualified scope and the recorded condition-key fix where needed; do not hide a key-collision defect by omitting isolation predicates. |
| Empty sum is missing or throws a cast error | The overall analytic carrier/alias and native nullable numeric conversion. | Preserve the one-row count 0/sum null result; use this language's analytic values, not typed Order accessors or required non-null casts. |
| Facets or sum disagree with the visible page | Filters and difference between full matching set, parent limit and child preview. | Repeat buyer/currency/minimum on every request; compare totals for the full set rather than summing a truncated preview. |

## Existing evidence and continuation {#evidence}

The [pagination receipt](/examples/order/p2-pages/evidence/native-sqlite-2026-10-27.json)
retains the original bounded/export campaign. The
[core insights receipt](/examples/order/p2-insights/evidence/native-sqlite-2026-10-27.json)
reruns export plus retained-ID and summary cases with the exact source quoted here.
Inspect `runtimes.swift.verification.cases.continuous-pages`, `retained-id-pages`
and `order-analytics`: native reports/plans, store keys/events, provider SQL and
unchanged full snapshots supply different parts of the explanation.

These are local SQLite, fixed-data reads with the recorded runtime and
application adapters. Existing published failures, pending-release marks,
generator repairs pending deployment, School and every earlier Order receipt
remain scoped and unchanged. See the [Swift troubleshooting guide](/docs/languages/swift/debugging#order-query-troubleshooting),
[query API guide](/docs/reference/order-api-usage#query-recipes) and
[coverage matrix](/docs/reference/seven-language-doc-coverage#order-queries).

## Continue with buyer and tenant isolation

Use [Swift Order Isolation](/docs/languages/swift-order-isolation) to upgrade the
model to v1.1 and build root/buyer scope from an application-owned trusted session.
