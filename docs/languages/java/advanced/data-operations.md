---
title: Java Advanced Data Operations
description: Executable School multi-entity rollback, synchronized concurrent writes, continuous and retained-ID pagination, paging boundaries, nested predicates, empty results, filtered children, analytics and deletion checks for Java.
---

# Java Advanced Data Operations

**2026-10-27: 34/34 scenario assertions and all eight baseline SQLite checkpoints plus four isolated mutation databases PASS on the published runtime.**

[Shared School model](/examples/school/model.xml), [five-school fixture](/examples/school/advanced/fixture.json), [expected results](/examples/school/advanced/expectations.json), [coverage priorities](/docs/core/getting-started/school-advanced-scenarios#coverage-priorities), and [dated receipt](/examples/school/advanced/verification-transactions-2026-10-27.json).

The excerpts below are synchronized from the [complete executable application](/examples/school/advanced/java/SchoolCheck.java).
Its imports, composition root and result-reporting helpers are in that file.
Follow the [shared setup and evidence contract](/docs/core/getting-started/school-advanced-scenarios)
before adapting these calls. Request current entity/action Assist, then scoped field
Assist; keep generated domain libraries unchanged.

Grouped queries use `aggregation(context).toList()`. Relation metrics use typed lists and `getDynamicProperty(alias)`. Catch the public `ConcurrentModifyException` for stale writes.

Run from the site checkout with the native prerequisites in the
[seven-runtime baseline](/docs/core/getting-started/school-seven-runtimes):

```bash
node scripts/school-examples.mjs --suite advanced --language java
```

## Filtered pagination {#pagination}

Active schools with capacity at least 500 have total 3. Offset 1, limit 2 returns Riverside then West.

```java
var page = Q.schoolsWithMinimalFields().selectName().whichAreActive()
    .withStudentCapacityGreaterThanOrEqualTo(500)
    .orderByStudentCapacityDescending().orderByIdAscending().offset(1, 2).count()
    .comment("Page active schools by capacity").purpose("Review the School directory")
    .executeForList(context);
report("pagination", Map.of("names", page.stream().map(s -> E.school(s).getName().eval()).toList(), "total", page.getTotalCount()));
```

## Two loaded relations {#relations}

Riverside resolves to PRIMARY and Campus Learning Platform through selected child requests.

```java
var rows = Q.schoolsWithMinimalFields().selectName().withNameIs("Riverside Primary School")
    .selectSchoolTypeWith(Q.schoolTypesWithMinimalFields().selectCode())
    .selectPlatformWith(Q.platformsWithMinimalFields().selectName()).limit(2)
    .comment("Load School type and platform").purpose("Review loaded School relations")
    .executeForList(context);
if (rows.size() != 1) throw new IllegalStateException("Expected one School");
var school = rows.get(0);
report("relations", Map.of("school", E.school(school).getName().eval(),
    "type", E.schoolType(E.school(school).getSchoolType().eval()).getCode().eval(),
    "platform", E.platform(E.school(school).getPlatform().eval()).getName().eval()));
```

## Grouped analytics {#groups}

PRIMARY: count 3, sum 1600, average 533.3333333333334; SECONDARY: count 2, sum 1700, average 850.

```java
var groups = Q.schools().groupBySchoolTypeAs("type").countAs("count")
    .sumStudentCapacityAs("total").avgStudentCapacityAs("average").limit(10)
    .comment("Group School capacity by type").purpose("Verify provider aggregation")
    .aggregation(context);
report("groups", groups.toList());
```

## Relation metrics {#relation-metrics}

SchoolType parents return the same counts and sums without loading their child lists.

```java
var cards = Q.schoolTypesWithMinimalFields().selectCode().countSchoolsAs("count")
    .sumStudentCapacityOfSchoolsAs("total", Q.schools()).orderByCodeAscending().limit(10)
    .comment("Calculate SchoolType relation metrics").purpose("Verify provider relation aggregation")
    .executeForList(context);
var metrics = new TreeMap<String, Object>();
for (var card : cards) metrics.put(E.schoolType(card).getCode().eval(),
    Map.of("count", card.getDynamicProperty("count"), "total", card.getDynamicProperty("total")));
report("relation-metrics", metrics);
```

## Two Facets and zero buckets {#facets}

Filtering to Riverside yields PRIMARY: 1 and SECONDARY: 0 with include-all, only PRIMARY: 1 with matched-only, and platform count 1.

```java
var allRows = facets(context, true, "Riverside Primary School");
var matched = facets(context, false, "Riverside Primary School");
SmartList<SchoolType> allBuckets = allRows.getFacet("types"), matchedBuckets = matched.getFacet("types");
SmartList<Platform> platformBuckets = allRows.getFacet("platforms");
var allValues = new TreeMap<String, Object>();
var matchedValues = new TreeMap<String, Object>();
var platforms = new TreeMap<String, Object>();
for (var bucket : allBuckets) allValues.put(E.schoolType(bucket).getCode().eval(), bucket.getDynamicProperty("count"));
for (var bucket : matchedBuckets) matchedValues.put(E.schoolType(bucket).getCode().eval(), bucket.getDynamicProperty("count"));
for (var bucket : platformBuckets) platforms.put(E.platform(bucket).getName().eval(), bucket.getDynamicProperty("count"));
report("facets", Map.of("includeAll", allValues, "matchedOnly", matchedValues, "platforms", platforms,
    "rows", allRows.stream().map(s -> E.school(s).getName().eval()).toList()));
```

## Top-N for two parents {#top-n}

PRIMARY returns Riverside and West; SECONDARY returns Lakeside and Hill. The child limit applies independently to each parent.

```java
var types = Q.schoolTypesWithMinimalFields().selectCode()
    .selectSchoolListWith(Q.schoolsWithMinimalFields().selectName()
        .orderByStudentCapacityDescending().orderByIdAscending().limit(2))
    .orderByCodeAscending().limit(10)
    .comment("Load the two largest schools for each type").purpose("Verify Top-N across two parents")
    .executeForList(context);
var top = new TreeMap<String, Object>();
for (var type : types) {
    var names = new ArrayList<String>();
    for (int i = 0; i < E.schoolType(type).getSchoolList().size().eval(); i++)
        names.add(E.schoolType(type).getSchoolList().get(i).getName().eval());
    top.put(E.schoolType(type).getCode().eval(), names);
}
report("top-n", top);
```

## Multiple pages and stable ties {#page-boundaries}

Traverse all five Schools with page size 2 and a final empty page. Capacity descending, name ascending and ID ascending order the two capacity-500 rows as Hill then West. Every page, including the empty tail, reports total 5. This is offset paging, not a continuous cursor.

```java
var pages = new ArrayList<Object>(); var totals = new ArrayList<Object>();
for (int offset : new int[]{0, 2, 4, 6}) {
    var page = Q.schoolsWithMinimalFields().selectName()
        .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(offset, 2).count()
        .comment("Traverse School pages including an empty tail").purpose("Verify stable page boundaries")
        .executeForList(context);
    pages.add(page.stream().map(s -> E.school(s).getName().eval()).toList()); totals.add(page.getTotalCount());
}
report("page-boundaries", Map.of("pages", pages, "totals", totals));
```

## No-match page {#empty-page}

A filter matching no School returns an empty page and exact total 0, even with a nonzero offset.

```java
var page = Q.schoolsWithMinimalFields().selectName().withNameIs("No such School")

    .orderByStudentCapacityDescending().orderByIdAscending().offset(1, 2).count()
    .comment("Read a School filter with no matches").purpose("Verify empty page count")
    .executeForList(context);
report("empty-page", Map.of("names", page.stream().map(s -> E.school(s).getName().eval()).toList(), "total", page.getTotalCount()));
```

## Facets with no matching rows {#empty-facets}

A no-match query retains both zero-count SchoolType buckets with include-all. Matched-only type and platform Facets are empty, and the result page is empty.

```java
var allRows = facets(context, true, "No such School");
var matched = facets(context, false, "No such School");
SmartList<SchoolType> allBuckets = allRows.getFacet("types"), matchedBuckets = matched.getFacet("types");
SmartList<Platform> platformBuckets = allRows.getFacet("platforms");
var allValues = new TreeMap<String, Object>();
var matchedValues = new TreeMap<String, Object>();
var platforms = new TreeMap<String, Object>();
for (var bucket : allBuckets) allValues.put(E.schoolType(bucket).getCode().eval(), bucket.getDynamicProperty("count"));
for (var bucket : matchedBuckets) matchedValues.put(E.schoolType(bucket).getCode().eval(), bucket.getDynamicProperty("count"));
for (var bucket : platformBuckets) platforms.put(E.platform(bucket).getName().eval(), bucket.getDynamicProperty("count"));
report("empty-facets", Map.of("includeAll", allValues, "matchedOnly", matchedValues, "platforms", platforms,
    "rows", allRows.stream().map(s -> E.school(s).getName().eval()).toList()));
```

## Positive, negative and nested relation predicates {#relation-predicates}

Matching PRIMARY yields North, Riverside and West; excluding it yields Hill and Lakeside. A two-level School → SchoolType → Platform predicate returns the same three primary Schools. Predicates do not require loading the relation.

```java
var matching = Q.schoolsWithMinimalFields().selectName()
    .withSchoolTypeMatching(Q.schoolTypesWithMinimalFields().withCodeIs("PRIMARY"))
    .orderByNameAscending().limit(10).comment("Match School type by child request")
    .purpose("Verify relation predicate semantics").executeForList(context);
var excluding = Q.schoolsWithMinimalFields().selectName()
    .withoutSchoolTypeMatching(Q.schoolTypesWithMinimalFields().withCodeIs("PRIMARY"))
    .orderByNameAscending().limit(10).comment("Exclude School type by child request")
    .purpose("Verify negative relation predicates").executeForList(context);
var nested = Q.schoolsWithMinimalFields().selectName()
    .withSchoolTypeMatching(Q.schoolTypesWithMinimalFields().withCodeIs("PRIMARY")
        .withPlatformMatching(Q.platformsWithMinimalFields().withNameIs("Campus Learning Platform")))
    .orderByNameAscending().limit(10).comment("Match School through type and platform")
    .purpose("Verify two-level relation predicates").executeForList(context);
report("relation-predicates", Map.of("matching", matching.stream().map(s -> E.school(s).getName().eval()).toList(),
    "excluding", excluding.stream().map(s -> E.school(s).getName().eval()).toList(),
    "nested", nested.stream().map(s -> E.school(s).getName().eval()).toList()));
```

## Filtered children and an empty parent bucket {#filtered-children}

Select only inactive child Schools. Both SchoolType parents remain present: PRIMARY has a loaded empty list and SECONDARY contains Hill. Filtering a selected child list must not filter out its parent.

```java
var types = Q.schoolTypesWithMinimalFields().selectCode()
    .selectSchoolListWith(Q.schoolsWithMinimalFields().selectName().whichAreNotActive()
        .orderByStudentCapacityDescending().orderByIdAscending().limit(2))
    .orderByCodeAscending().limit(10)
    .comment("Load inactive Schools for each type").purpose("Preserve parents with empty child lists")
    .executeForList(context);
var top = new TreeMap<String, Object>();
for (var type : types) {
    var names = new ArrayList<String>();
    for (int i = 0; i < E.schoolType(type).getSchoolList().size().eval(); i++)
        names.add(E.schoolType(type).getSchoolList().get(i).getName().eval());
    top.put(E.schoolType(type).getCode().eval(), names);
}
report("filtered-children", top);
```

## Filtered aggregates {#filtered-groups}

Active Schools with capacity at least 500 produce PRIMARY: count 2, sum 1300, average 650; SECONDARY: count 1, sum 1200, average 1200. The aggregate request carries the filters itself.

```java
var groups = Q.schools().whichAreActive().withStudentCapacityGreaterThanOrEqualTo(500).groupBySchoolTypeAs("type").countAs("count")
    .sumStudentCapacityAs("total").avgStudentCapacityAs("average").limit(10)
    .comment("Aggregate active Schools with capacity at least 500").purpose("Verify provider aggregation")
    .aggregation(context);
report("filtered-groups", groups.toList());
```

## Reject blank query intent {#blank-intent}

Separate bounded queries supply a blank comment or a blank purpose. Both must reject execution with an intent-related diagnostic; a successful query or an unrelated error fails this case.

```java
var rejected = new ArrayList<Boolean>();
for (var intent : List.of(new String[]{" ", "Verify blank comment rejection"}, new String[]{"Check blank purpose rejection", " "})) {
    boolean denied = false;
    try { Q.schoolsWithMinimalFields().limit(1).comment(intent[0]).purpose(intent[1]).executeForList(context); }
    catch (RuntimeException error) {
        if (!error.toString().toLowerCase().matches("(?s).*(comment|purpose|intent).*") ) throw error;
        denied = true;
    }
    rejected.add(denied);
}
report("blank-intent", Map.of("blankComment", rejected.get(0), "blankPurpose", rejected.get(1)));
```

## Group analytics after deletion {#deleted-groups}

After Riverside is updated and Hill is deleted, PRIMARY has count 3 and sum 1750; SECONDARY has count 1 and sum 1200. Tombstones must not inflate ordinary aggregates.

```java
var groups = Q.schools().groupBySchoolTypeAs("type").countAs("count")
    .sumStudentCapacityAs("total").avgStudentCapacityAs("average").limit(10)
    .comment("Aggregate surviving Schools after deletion").purpose("Verify provider aggregation")
    .aggregation(context);
report("deleted-groups", groups.toList());
```

## Relation metrics after deletion {#deleted-metrics}

SchoolType relation counts and sums must agree with the surviving School rows: PRIMARY 3/1750, SECONDARY 1/1200.

```java
var cards = Q.schoolTypesWithMinimalFields().selectCode().countSchoolsAs("count")
    .sumStudentCapacityOfSchoolsAs("total", Q.schools()).orderByCodeAscending().limit(10)
    .comment("Calculate relation metrics after School deletion").purpose("Verify provider relation aggregation")
    .executeForList(context);
var metrics = new TreeMap<String, Object>();
for (var card : cards) metrics.put(E.schoolType(card).getCode().eval(),
    Map.of("count", card.getDynamicProperty("count"), "total", card.getDynamicProperty("total")));
report("deleted-metrics", metrics);
```

## Facet totals after deletion {#deleted-facets}

Ordinary type Facets count PRIMARY: 3 and SECONDARY: 1; platform count is 4. The two-row page is Lakeside then Riverside, so facet totals must ignore the page limit and exclude the tombstone.

```java
var allRows = facets(context, true, "School");
var matched = facets(context, false, "School");
SmartList<SchoolType> allBuckets = allRows.getFacet("types"), matchedBuckets = matched.getFacet("types");
SmartList<Platform> platformBuckets = allRows.getFacet("platforms");
var allValues = new TreeMap<String, Object>();
var matchedValues = new TreeMap<String, Object>();
var platforms = new TreeMap<String, Object>();
for (var bucket : allBuckets) allValues.put(E.schoolType(bucket).getCode().eval(), bucket.getDynamicProperty("count"));
for (var bucket : matchedBuckets) matchedValues.put(E.schoolType(bucket).getCode().eval(), bucket.getDynamicProperty("count"));
for (var bucket : platformBuckets) platforms.put(E.platform(bucket).getName().eval(), bucket.getDynamicProperty("count"));
report("deleted-facets", Map.of("includeAll", allValues, "matchedOnly", matchedValues, "platforms", platforms,
    "rows", allRows.stream().map(s -> E.school(s).getName().eval()).toList()));
```

## Ordinary children after deletion {#deleted-children}

After restart, PRIMARY returns Riverside and West; SECONDARY returns only Lakeside. A deleted child cannot appear in an ordinary selected relation.

```java
var types = Q.schoolTypesWithMinimalFields().selectCode()
    .selectSchoolListWith(Q.schoolsWithMinimalFields().selectName()
        .orderByStudentCapacityDescending().orderByIdAscending().limit(2))
    .orderByCodeAscending().limit(10)
    .comment("Load surviving Schools for each type").purpose("Exclude tombstones from ordinary child lists")
    .executeForList(context);
var top = new TreeMap<String, Object>();
for (var type : types) {
    var names = new ArrayList<String>();
    for (int i = 0; i < E.schoolType(type).getSchoolList().size().eval(); i++)
        names.add(E.schoolType(type).getSchoolList().get(i).getName().eval());
    top.put(E.schoolType(type).getCode().eval(), names);
}
report("deleted-children", top);
```

## Deleted-only children preserve live parents {#deleted-child-tombstones}

Explicit deleted-only child selection yields an empty PRIMARY list and Hill under SECONDARY. Both live parents remain visible; the child version filter cannot change parent visibility.

```java
var types = Q.schoolTypesWithMinimalFields().selectCode()
    .selectSchoolListWith(Q.schoolsWithMinimalFields().selectName().deletedRowsOnly()
        .orderByStudentCapacityDescending().orderByIdAscending().limit(2))
    .orderByCodeAscending().limit(10)
    .comment("Load retired Schools for each live type").purpose("Keep child deletion scope separate from parent visibility")
    .executeForList(context);
var top = new TreeMap<String, Object>();
for (var type : types) {
    var names = new ArrayList<String>();
    for (int i = 0; i < E.schoolType(type).getSchoolList().size().eval(); i++)
        names.add(E.schoolType(type).getSchoolList().get(i).getName().eval());
    top.put(E.schoolType(type).getCode().eval(), names);
}
report("deleted-child-tombstones", top);
```

## Continuous pages in ascending ID order {#continuous-ascending}

Read offsets 0, 2 and 4 in one trusted context. The first page uses OFFSET; the next two report CURSOR_SEEK without duplicates or omissions.

```java
var pages = new ArrayList<Object>(); var plans = new ArrayList<Object>();
var totals = new ArrayList<Object>(); var observedCounts = new ArrayList<Object>();
for (int[] step : new int[][]{{0,0},{2,0},{4,0}}) {
    var page = Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(step[1])
        .orderByIdAscending().offset(step[0], 2).optimizeForContinuousPageFetch("continuous-ascending", 60)
        .comment("Browse School pagination").purpose("Verify continuous-ascending").executeForList(context);
    pages.add(page.stream().map(s -> E.school(s).getName().eval()).toList());
    plans.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.CONTINUOUS_PAGE_PLAN));

}
report("continuous-ascending", Map.of("pages", pages, "plans", plans));
```

## Continuous pages in descending ID order {#continuous-descending}

Traverse the same five Schools in reverse ID order and observe two CURSOR_SEEK plans.

```java
var pages = new ArrayList<Object>(); var plans = new ArrayList<Object>();
var totals = new ArrayList<Object>(); var observedCounts = new ArrayList<Object>();
for (int[] step : new int[][]{{0,0},{2,0},{4,0}}) {
    var page = Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(step[1])
        .orderByIdDescending().offset(step[0], 2).optimizeForContinuousPageFetch("continuous-descending", 60)
        .comment("Browse School pagination").purpose("Verify continuous-descending").executeForList(context);
    pages.add(page.stream().map(s -> E.school(s).getName().eval()).toList());
    plans.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.CONTINUOUS_PAGE_PLAN));

}
report("continuous-descending", Map.of("pages", pages, "plans", plans));
```

## Continuous cursor miss and recovery {#continuous-cache-miss}

Start at offset 2 without a cursor: observe CACHE_MISS, then reuse its boundary at offset 4.

```java
var pages = new ArrayList<Object>(); var plans = new ArrayList<Object>();
var totals = new ArrayList<Object>(); var observedCounts = new ArrayList<Object>();
for (int[] step : new int[][]{{2,0},{4,0}}) {
    var page = Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(step[1])
        .orderByIdAscending().offset(step[0], 2).optimizeForContinuousPageFetch("continuous-cache-miss", 60)
        .comment("Browse School pagination").purpose("Verify continuous-cache-miss").executeForList(context);
    pages.add(page.stream().map(s -> E.school(s).getName().eval()).toList());
    plans.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.CONTINUOUS_PAGE_PLAN));

}
report("continuous-cache-miss", Map.of("pages", pages, "plans", plans));
```

## Retained ID-set random page jumps {#id-set-jump}

Build at offset 4, then jump to 0, 2 and 6. Preserve capacity/name/ID order, exact total 5 and ID_SET_HIT even for the empty tail.

```java
var pages = new ArrayList<Object>(); var plans = new ArrayList<Object>();
var totals = new ArrayList<Object>(); var observedCounts = new ArrayList<Object>();
for (int[] step : new int[][]{{4,0},{0,0},{2,0},{6,0}}) {
    var page = Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(step[1])
        .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(step[0], 2).optimizePaginationWithIdSet("id-set-jump", 60, 100).count()
        .comment("Browse School pagination").purpose("Verify id-set-jump").executeForList(context);
    pages.add(page.stream().map(s -> E.school(s).getName().eval()).toList());
    plans.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_PLAN));
    totals.add(page.getTotalCount()); observedCounts.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_COUNT));
}
report("id-set-jump", Map.of("pages", pages, "plans", plans, "totals", totals, "observedCounts", observedCounts));
```

## Retained empty ID set {#id-set-empty}

Run the same unmatched predicate twice. Retain the empty set, report total 0 and transition from ID_SET_BUILD to ID_SET_HIT.

```java
var pages = new ArrayList<Object>(); var plans = new ArrayList<Object>();
var totals = new ArrayList<Object>(); var observedCounts = new ArrayList<Object>();
for (int[] step : new int[][]{{0,100000},{2,100000}}) {
    var page = Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(step[1])
        .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(step[0], 2).optimizePaginationWithIdSet("id-set-empty", 60, 100).count()
        .comment("Browse School pagination").purpose("Verify id-set-empty").executeForList(context);
    pages.add(page.stream().map(s -> E.school(s).getName().eval()).toList());
    plans.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_PLAN));
    totals.add(page.getTotalCount()); observedCounts.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_COUNT));
}
report("id-set-empty", Map.of("pages", pages, "plans", plans, "totals", totals, "observedCounts", observedCounts));
```

## ID-set safety-limit fallback {#id-set-overflow}

Set maxIds to 3 for five matching Schools. Observe LIMIT_EXCEEDED with a retained-count lower bound of 4; ordinary counted pagination still returns the correct page and exact total 5.

```java
var pages = new ArrayList<Object>(); var plans = new ArrayList<Object>();
var totals = new ArrayList<Object>(); var observedCounts = new ArrayList<Object>();
for (int[] step : new int[][]{{2,0}}) {
    var page = Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(step[1])
        .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(step[0], 2).optimizePaginationWithIdSet("id-set-overflow", 60, 3).count()
        .comment("Browse School pagination").purpose("Verify id-set-overflow").executeForList(context);
    pages.add(page.stream().map(s -> E.school(s).getName().eval()).toList());
    plans.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_PLAN));
    totals.add(page.getTotalCount()); observedCounts.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_COUNT));
}
report("id-set-overflow", Map.of("pages", pages, "plans", plans, "totals", totals, "observedCounts", observedCounts));
```

## ID-set predicate isolation {#id-set-isolation}

Use one namespace with capacity thresholds 500, 1000 and 500. Distinct predicates build separate sets; returning to 500 hits its original set with exact total 4.

```java
var pages = new ArrayList<Object>(); var plans = new ArrayList<Object>();
var totals = new ArrayList<Object>(); var observedCounts = new ArrayList<Object>();
for (int[] step : new int[][]{{0,500},{0,1000},{0,500}}) {
    var page = Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(step[1])
        .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(step[0], 2).optimizePaginationWithIdSet("id-set-isolation", 60, 100).count()
        .comment("Browse School pagination").purpose("Verify id-set-isolation").executeForList(context);
    pages.add(page.stream().map(s -> E.school(s).getName().eval()).toList());
    plans.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_PLAN));
    totals.add(page.getTotalCount()); observedCounts.add(context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_COUNT));
}
report("id-set-isolation", Map.of("pages", pages, "plans", plans, "totals", totals, "observedCounts", observedCounts));
```

## Atomic Platform and School commit {#transaction-commit}

The commit control changes Platform to `Transactional Campus` and Riverside to capacity 810;
both versions become 2. The runner clones the seeded database for each case.
Rust uses one typed transaction capability for both audited saves; other runtimes
save the loaded Platform graph and its School child.

```java
boolean rollback = "transaction-rollback".equals(System.getenv("SCHOOL_SCENARIO"));
var root = Q.platforms().selectSchoolListWith(Q.schools().withNameIs("Riverside Primary School").limit(2))
    .limit(2).comment("Load the Platform and School transaction graph").purpose("Verify atomic graph writes").executeForOne(context);
var child = root.getSchoolList().get(0);
if (rollback) { var winner = load(context, "Riverside Primary School"); winner.updateStudentCapacity(801);
    winner.auditAs("Advance School before the stale graph").save(context); }
root.updateName("Transactional Campus"); child.updateStudentCapacity(810);
System.out.println("SCHOOL_GRAPH_ATTEMPT");
boolean rejected = false;
try { root.auditAs("Revise Platform and School atomically").save(context); }
catch (RuntimeException error) {
    if (!rollback || (!(error instanceof io.teaql.core.ConcurrentModifyException)
        && !error.toString().toLowerCase().matches("(?s).*(version|optimistic|conflict|stale).*$"))) throw error;
    rejected = true;
}
report(System.getenv("SCHOOL_SCENARIO"), Map.of("rejected", rejected));
```

## Multi-entity rollback {#transaction-rollback}

The same block first commits an independent School revision to capacity 801/version 2,
then attempts the stale Platform/School graph. Require an optimistic conflict.
The SQL trace must show Platform UPDATE before the failing School UPDATE.
The read-only database check requires the original Platform name, version and update time,
and keeps the independently committed School revision. No compensating writes are used.

## Concurrent writes to one School {#concurrent-same}

Two separate processes load version 1, write readiness records, then wait for the runner
to release a shared barrier. Exactly one save commits and one reports an optimistic conflict.
The final capacity must match the actual winner (811 or 822), at version 2.
A locked/busy database error fails the test; it is never counted as an optimistic conflict.

```java
String target = System.getenv("SCHOOL_TARGET"), worker = System.getenv("SCHOOL_WORKER");
var row = load(context, target); var observedVersion = E.school(row).getVersion().eval();
var barrier = Path.of(System.getenv("SCHOOL_BARRIER"));
java.nio.file.Files.writeString(barrier.resolve(worker + ".ready"), JSON.writeValueAsString(Map.of("observedVersion", observedVersion)));
long deadline = System.nanoTime() + 30_000_000_000L;
while (!java.nio.file.Files.exists(barrier.resolve("release"))) {
    if (System.nanoTime() > deadline) throw new IllegalStateException("Barrier timeout"); Thread.sleep(10);
}
row.updateStudentCapacity(worker.equals("a") ? 811 : 822);
String outcome = "committed", conflictReason = "";
try { row.auditAs("Concurrent School capacity revision").save(context); }
catch (RuntimeException error) {
    if (!(error instanceof io.teaql.core.ConcurrentModifyException)
        && !error.toString().toLowerCase().matches("(?s).*(version|optimistic|conflict|stale).*$")) throw error;
    outcome = "conflict"; conflictReason = error.toString();
}
System.out.println("SCHOOL_WORKER " + JSON.writeValueAsString(Map.of("worker", worker, "target", target, "observedVersion", observedVersion, "outcome", outcome, "conflictReason", conflictReason)));
```

## Concurrent writes to different Schools {#concurrent-distinct}

The same worker block targets Riverside for worker a and North for worker b.
Both must commit, leaving capacities 811 and 822 at version 2. All other rows,
relations, identity and creation time must be unchanged.

## Audited update and stale version {#update}

The complete program loads Riverside twice, changes the first copy from 800 to
950, and saves it with an audit reason. Its version must change from 1 to 2.
Saving the independently loaded stale copy at 999 must fail; a fresh process
must still read capacity 950 and version 2. The read-only SQLite checker verifies
that no other School changed and that IDs and creation timestamps remain stable.

## Soft deletion and restart {#delete}

The program marks Hill for deletion and saves with an audit reason. Normal
queries must return zero rows; after restart, the deleted-only query must return
exactly one tombstone. SQLite must retain Hill at version -2. The published
TypeScript 0.3.1 pair fails that final query in the [earlier receipt](/examples/school/advanced/verification-2026-10-27.json).
The qualified TypeScript workspace fix passes it; the expected value remains 1.

## Scope of this check

These are local SQLite results for the exact recorded dependencies. They do not
certify PostgreSQL/MySQL, sustained concurrency stress, browser or TFP execution,
pagination TTL/invalidation, concurrent retained-set changes, provider/commit fault injection, the complete Null/NotLoaded
projection contract, migrations, or deployment-specific access policies. See the
[prioritized remaining gaps](/docs/core/getting-started/school-advanced-scenarios#coverage-priorities).
The older stale-write check uses sequential copies; the new concurrent cases use two synchronized native processes. This is not a sustained-write stress test. Runtime and generator release status remain separate in the receipt.
