---
slug: /languages/java-order-queries
title: Java Order Export, Retained Pages and Summaries
description: Sequential Order export, retained-ID page jumps and provider summaries in Java, with native plans, result shapes and troubleshooting.
verification_status: version-sensitive
verified_version: order-p2-insights-native-sqlite-2026-10-27
authority: retained-order-pagination-insights-applications-and-source-bound-receipts
owner: java-runtime-and-documentation-maintainers
update_trigger: paging-store-observation-aggregate-result-or-release-qualification-change
---

# Java Order Queries

Choose a query strategy for the reader's task: export the complete matching
identity set in sequence, jump between pages of a retained ID set, or calculate
counts and money for the whole filtered set. Work through the
[Java first Order tutorial](/docs/languages/java-order-tutorial) for setup
and typed Q/E reads; use the [mutation recipes](/docs/languages/java-order-mutations)
when changing an Order.

Core Order export, retained IDs and summaries pass on the recorded **published Java runtime**. The later JDBC lifecycle/soak fix stays **WORKSPACE PASS — RELEASE PENDING** for its separate scope. Existing pagination/append Assist deployment qualifications remain unchanged.

For the selection tradeoffs, read [keyset vs offset pagination, exact counts and
random access](/docs/core/core-concepts/pagination) before choosing an optimizer.

## Prepare the right data and context {#prepare}

All three recipes use the evaluated **Order v1.0 model**, the
[complete native application](/examples/order/p2-insights/native/java/OrderCheck.java)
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

<!-- order-excerpt: static/examples/order/p2-insights/native/java/OrderCheck.java -->
```java
private static Object exportPages(UserContext context) {
    String mode=System.getenv("ORDER_EXPORT_MODE");boolean complete=mode.equals("asc")||mode.equals("desc");
    require(List.of("asc","desc","miss","composite","predicate").contains(mode),"Unknown export mode");
    var pages=new ArrayList<Object>();int fallback=0,seek=0;boolean ended=false;System.out.println("ORDER_PAGES_BEGIN");
    for(int index=0;index<(complete?10:2);index++) {
        int offset=(index+(mode.equals("miss")?1:0))*3;String buyer=mode.equals("predicate")&&index==1?"BUYER-CONTROL":"BUYER-EXPORT";
        var query=Q.customerOrders().withBuyerReferenceIs(buyer);
        if(mode.equals("composite"))query.orderByTotalMinorAscending().orderByIdAscending();
        else if(mode.equals("desc"))query.orderByIdDescending();else query.orderByIdAscending();
        System.out.println("ORDER_EXPORT_PAGE "+index);
        var page=query.offset(offset,3).optimizeForContinuousPageFetch("order-export-"+mode,300).count()
            .comment("Export Order pages").purpose("Export complete bounded Order identities through one trusted context").executeForList(context);
        String plan=(String)context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.CONTINUOUS_PAGE_PLAN);
        require(plan!=null,"Missing native cursor observation");if(plan.equals("CURSOR_SEEK"))seek++;else if(plan.startsWith("OFFSET_FALLBACK:"))fallback++;
        pages.add(object("offset",offset,"buyer",buyer,"rows",pageRows(page,false),"total",page.getTotalCount(),"plan",plan));
        if(complete&&page.isEmpty()){ended=true;break;}
    }
    require(!complete||ended,"Export page budget exhausted");return object("mode",mode,"pages",pages,"fallbackCount",fallback,"seekCount",seek);
}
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
Read this language's observation immediately after the request: `context.getAttribute(PortableSQLRepository.CONTINUOUS_PAGE_PLAN)`.
The SmartList exact-count carrier is `page.getTotalCount()`.

| `ORDER_EXPORT_MODE` | How to interpret it |
| --- | --- |
| `asc` / `desc` | All eight matching identities once, in forward/reverse ID order; 3, 3, 2, 0 rows. |
| `miss` | Start a new sequence at offset 3: CACHE_MISS, then CURSOR_SEEK at 6. |
| `composite` | Total then ID ordering: retain the native offset-fallback explanation instead of claiming an ID seek. |
| `predicate` | Change to the control buyer at offset 3 in the same context: CACHE_MISS, zero rows, exact total 1. |

The recorded Java composite-sort plans are: `OFFSET_FALLBACK:FIRST_PAGE` at offset 0, then `OFFSET_FALLBACK:ORDER_NOT_SINGLE` at offset 3.
Starting another process resets this in-memory sequence. The retained restart
control starts at the first page again; the old namespace alone does not restore
a process-local cursor. Fixed-data completeness is established here; the recipe
does not establish a snapshot-consistent export during concurrent writes or test
continuous-cursor expiry just because a TTL parameter is present.

### Run the existing export

From the site root with the retained built workspace present:

```bash
export ORDER_WORKSPACE="$PWD/artifacts/order/2026-10-27/java/java-app-console"
export ORDER_FIXTURE="$PWD/static/examples/order/p2-pages/fixture.json"
export ORDER_INSIGHTS_FIXTURE="$PWD/static/examples/order/p2-insights/fixture.json"
export ORDER_DATABASE="$(mktemp -d)/export.sqlite"
cd "$ORDER_WORKSPACE"
run_order_phase() { java -jar target/order-workflow-service-0.0.1-SNAPSHOT.jar --phase="$1" --teaql.datasource.url="jdbc:sqlite:$ORDER_DATABASE"; }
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

<!-- order-excerpt: static/examples/order/p2-insights/native/java/OrderCheck.java -->
```java
String mode=System.getenv("ORDER_RETAINED_MODE");var store=new ObservedIds();context.putAttribute(io.teaql.core.IdSetStore.class.getName(),store);
```

`ObservedIds` implements the public `IdSetStore` and delegates to the runtime `InMemoryIdSetStore`; its event list and `lastKey` are application instrumentation. The context registers that wrapper under `IdSetStore.class.getName()`. Invalidation delegates to the native store for the actual observed key.

Then the existing loop executes this request, with its current mode, offset and
buyer already selected. The mode selects TTL/capacity 300/20 normally, 1/20
for expiry or 300/4 for overflow:

<!-- order-excerpt: static/examples/order/p2-insights/native/java/OrderCheck.java -->
```java
var page=Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs("USD").orderByTotalMinorAscending().orderByIdAscending()
    .offset(offsets[index],3).optimizePaginationWithIdSet("order-retained-"+mode,mode.equals("expiry")?1:300,mode.equals("overflow")?4:20).count()
    .comment("Read retained Order IDs").purpose("Verify random jumps and retained-set lifecycle").executeForList(context);
```

Observe the native plan/count through `getAttribute(PortableSQLRepository.ID_SET_PLAN)` and `getAttribute(PortableSQLRepository.ID_SET_COUNT)`. That observation and the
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

<!-- order-excerpt: static/examples/order/p2-insights/native/java/OrderCheck.java -->
```java
var groups=Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
    .groupByOrderStatusAs("statusId").countAs("count").sumTotalMinorAs("totalMinor").limit(4)
    .comment("Summarize filtered Order amounts by status").purpose("Compute same-currency Order summaries in the provider").aggregation(context).toList();
```

Separate overall aggregate:

<!-- order-excerpt: static/examples/order/p2-insights/native/java/OrderCheck.java -->
```java
var summary=Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
    .countAs("count").sumTotalMinorAs("totalMinor").limit(1)
    .comment("Summarize the complete filtered Order set").purpose("Compare exact counts and money independent of page size").aggregation(context).toList();
```

The provider performs the SUM and GROUP BY. The application only converts fields
for the shared report; it does not sum the visible page to invent a grand total.
Money in these fixtures remains integer minor units, with one selected currency.

The grouped request explicitly aliases the status key as **`statusId`**. `aggregation(context).toList()` supplies analytic map-like rows with `count` and `totalMinor`; the overall aggregate remains a one-row collection. Facets instead use a typed `SmartList<OrderStatus>`: the example reads `E.orderStatus(status).getCode().eval()` and `status.getDynamicProperty("count")`.

### Facets and bounded row previews

The existing loop runs this Facet request with all-status buckets and then
with matched-only buckets:

<!-- order-excerpt: static/examples/order/p2-insights/native/java/OrderCheck.java -->
```java
var page=Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
    .facetByOrderStatusAs("statuses",Q.orderStatusesWithMinimalFields().selectCode().countCustomerOrdersAs("count").limit(4),all)
    .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(1)).orderByIdAscending().limit(3).count()
    .comment("Read Order status buckets and bounded item previews").purpose("Keep rows facets and counts on the same filtered set").executeForList(context);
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
Inspect `runtimes.java.verification.cases.continuous-pages`, `retained-id-pages`
and `order-analytics`: native reports/plans, store keys/events, provider SQL and
unchanged full snapshots supply different parts of the explanation.

These are local SQLite, fixed-data reads with the recorded runtime and
application adapters. Existing published failures, pending-release marks,
generator repairs pending deployment, School and every earlier Order receipt
remain scoped and unchanged. See the [Java troubleshooting guide](/docs/languages/java/debugging#order-query-troubleshooting),
[query API guide](/docs/reference/order-api-usage#query-recipes) and
[coverage matrix](/docs/reference/seven-language-doc-coverage#order-queries).

## Continue with buyer and tenant isolation

Use [Java Order Isolation](/docs/languages/java-order-isolation) to upgrade the
model to v1.1 and build root/buyer scope from an application-owned trusted session.
