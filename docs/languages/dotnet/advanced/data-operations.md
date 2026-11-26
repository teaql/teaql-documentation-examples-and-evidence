---
title: C# / .NET Advanced Data Operations
description: Executable School multi-entity rollback, synchronized concurrent writes, continuous and retained-ID pagination, paging boundaries, nested predicates, empty results, filtered children, analytics and deletion checks for C# / .NET.
---

# C# / .NET Advanced Data Operations

**2026-10-27: 34/34 scenario assertions and all eight baseline SQLite checkpoints plus four isolated mutation databases PASS on the qualified workspace runtime — RELEASE PENDING.**

[Shared School model](/examples/school/model.xml), [five-school fixture](/examples/school/advanced/fixture.json), [expected results](/examples/school/advanced/expectations.json), [coverage priorities](/docs/core/getting-started/school-advanced-scenarios#coverage-priorities), and [dated receipt](/examples/school/advanced/verification-transactions-2026-10-27.json).

The excerpts below are synchronized from the [complete executable application](/examples/school/advanced/dotnet/Program.cs).
Its imports, composition root and result-reporting helpers are in that file.
Follow the [shared setup and evidence contract](/docs/core/getting-started/school-advanced-scenarios)
before adapting these calls. Request current entity/action Assist, then scoped field
Assist; keep generated domain libraries unchanged.

Analytic `Record` fields are TeaQL `Value` objects. Read numbers with `TryF64()` and text with `TryText()`; do not cast the wrapper through `Convert`. The native group key is `school_type`. A stale write in 0.3.1 reports missing authoritative persisted state, followed by an independent database check. The workspace repair separates continuous cursor execution from ID sets and retains fallback observations: **WORKSPACE PASS — RELEASE PENDING**.

Run from the site checkout with the native prerequisites in the
[seven-runtime baseline](/docs/core/getting-started/school-seven-runtimes):

```bash
node scripts/school-examples.mjs --suite advanced --language dotnet --dotnet-runtime ../teaql-dotnet-pagination
```

## Filtered pagination {#pagination}

Active schools with capacity at least 500 have total 3. Offset 1, limit 2 returns Riverside then West.

```csharp
var page = await Q.SchoolsWithMinimalFields().SelectName().WhichAreActive()
    .WithStudentCapacityGreaterThanOrEqualTo(500)
    .OrderByStudentCapacityDescending().OrderByIdAscending().Offset(1).Limit(2).Count()
    .Comment("Page active schools by capacity").Purpose("Review the School directory")
    .ExecuteForListAsync(context);
Report("pagination", new { names = page.Select(s => E.School(s).Name().Eval()), total = page.TotalCount });
```

## Two loaded relations {#relations}

Riverside resolves to PRIMARY and Campus Learning Platform through selected child requests.

```csharp
var rows = await Q.SchoolsWithMinimalFields().SelectName().WithNameIs("Riverside Primary School")
    .SelectSchoolTypeWith(Q.SchoolTypesWithMinimalFields().SelectCode())
    .SelectPlatformWith(Q.PlatformsWithMinimalFields().SelectName()).Limit(2)
    .Comment("Load School type and platform").Purpose("Review loaded School relations")
    .ExecuteForListAsync(context);
var one = rows.Single();
Report("relations", new { school = E.School(one).Name().Eval(),
    type = E.SchoolType(E.School(one).SchoolType().Eval()!).Code().Eval(),
    platform = E.Platform(E.School(one).Platform().Eval()!).Name().Eval() });
```

## Grouped analytics {#groups}

PRIMARY: count 3, sum 1600, average 533.3333333333334; SECONDARY: count 2, sum 1700, average 850.

```csharp
var groups = await Q.Schools().GroupBySchoolType().CountAs("count")
    .SumStudentCapacityAs("total").AvgStudentCapacityAs("average").Limit(10)
    .Comment("Group School capacity by type").Purpose("Verify provider aggregation")
    .ExecuteForRowsAsync(context);
Report("groups", groups.Rows.Select(r => new { type = Number(r["school_type"]), count = Number(r["count"]),
    total = Number(r["total"]), average = Number(r["average"]) }));
```

## Relation metrics {#relation-metrics}

SchoolType parents return the same counts and sums without loading their child lists.

```csharp
var cards = await Q.SchoolTypesWithMinimalFields().SelectCode().CountSchoolsAs("count")
    .SumStudentCapacityOfSchoolsAs("total", Q.Schools()).OrderByCodeAscending().Limit(10)
    .Comment("Calculate SchoolType relation metrics").Purpose("Verify provider relation aggregation")
    .ExecuteForRowsAsync(context);
Report("relation-metrics", cards.Rows.ToDictionary(r => Text(r["code"]),
    r => new { count = Number(r["count"]), total = Number(r["total"]) }));
```

## Two Facets and zero buckets {#facets}

Filtering to Riverside yields PRIMARY: 1 and SECONDARY: 0 with include-all, only PRIMARY: 1 with matched-only, and platform count 1.

```csharp
var allRows = await Q.SchoolsWithMinimalFields().SelectName().WithNameIs("Riverside Primary School")
    .FacetBySchoolTypeAs("types", Q.SchoolTypesWithMinimalFields().SelectCode().CountSchoolsAs("count"), true)
    .FacetByPlatformAs("platforms", Q.PlatformsWithMinimalFields().SelectName().CountSchoolsAs("count"), false)
    .OrderByIdAscending().Limit(2)
    .Comment("Facet the matching School set").Purpose("Compare zero and matched buckets")
    .ExecuteForListAsync(context);
var matched = await Q.SchoolsWithMinimalFields().SelectName().WithNameIs("Riverside Primary School")
    .FacetBySchoolTypeAs("types", Q.SchoolTypesWithMinimalFields().SelectCode().CountSchoolsAs("count"), false)
    .OrderByIdAscending().Limit(2)
    .Comment("Facet only matched School types").Purpose("Compare zero and matched buckets")
    .ExecuteForListAsync(context);
Report("facets", new { includeAll = allRows.Facet("types")!.ToDictionary(r => Text(r["code"]), r => Number(r["count"])),
    matchedOnly = matched.Facet("types")!.ToDictionary(r => Text(r["code"]), r => Number(r["count"])),
    platforms = allRows.Facet("platforms")!.ToDictionary(r => Text(r["name"]), r => Number(r["count"])),
    rows = allRows.Select(s => E.School(s).Name().Eval()) });
```

## Top-N for two parents {#top-n}

PRIMARY returns Riverside and West; SECONDARY returns Lakeside and Hill. The child limit applies independently to each parent.

```csharp
var types = await Q.SchoolTypesWithMinimalFields().SelectCode()
    .SelectSchoolListWith(Q.SchoolsWithMinimalFields().SelectName()
        .OrderByStudentCapacityDescending().OrderByIdAscending().Limit(2))
    .OrderByCodeAscending().Limit(10)
    .Comment("Load the two largest schools for each type").Purpose("Verify Top-N across two parents")
    .ExecuteForListAsync(context);
Report("top-n", types.ToDictionary(t => E.SchoolType(t).Code().Eval()!, t =>
    Enumerable.Range(0, E.SchoolType(t).SchoolList().Size().Eval())
        .Select(i => E.SchoolType(t).SchoolList().Get(i).Name().Eval()).ToArray()));
```

## Multiple pages and stable ties {#page-boundaries}

Traverse all five Schools with page size 2 and a final empty page. Capacity descending, name ascending and ID ascending order the two capacity-500 rows as Hill then West. Every page, including the empty tail, reports total 5. This is offset paging, not a continuous cursor.

```csharp
var pages = new List<object>(); var totals = new List<object?>();
foreach (var offset in new[] {0, 2, 4, 6}) {
    var page = await Q.SchoolsWithMinimalFields().SelectName()
        .OrderByStudentCapacityDescending().OrderByNameAscending().OrderByIdAscending().Offset(offset).Limit(2).Count()
        .Comment("Traverse School pages including an empty tail").Purpose("Verify stable page boundaries")
        .ExecuteForListAsync(context);
    pages.Add(page.Select(s => E.School(s).Name().Eval()).ToArray()); totals.Add(page.TotalCount);
}
Report("page-boundaries", new { pages, totals });
```

## No-match page {#empty-page}

A filter matching no School returns an empty page and exact total 0, even with a nonzero offset.

```csharp
var page = await Q.SchoolsWithMinimalFields().SelectName().WithNameIs("No such School")

    .OrderByStudentCapacityDescending().OrderByIdAscending().Offset(1).Limit(2).Count()
    .Comment("Read a School filter with no matches").Purpose("Verify empty page count")
    .ExecuteForListAsync(context);
Report("empty-page", new { names = page.Select(s => E.School(s).Name().Eval()), total = page.TotalCount });
```

## Facets with no matching rows {#empty-facets}

A no-match query retains both zero-count SchoolType buckets with include-all. Matched-only type and platform Facets are empty, and the result page is empty.

```csharp
var allRows = await Q.SchoolsWithMinimalFields().SelectName().WithNameIs("No such School")
    .FacetBySchoolTypeAs("types", Q.SchoolTypesWithMinimalFields().SelectCode().CountSchoolsAs("count"), true)
    .FacetByPlatformAs("platforms", Q.PlatformsWithMinimalFields().SelectName().CountSchoolsAs("count"), false)
    .OrderByIdAscending().Limit(2)
    .Comment("Facet the matching School set").Purpose("Compare zero and matched buckets")
    .ExecuteForListAsync(context);
var matched = await Q.SchoolsWithMinimalFields().SelectName().WithNameIs("No such School")
    .FacetBySchoolTypeAs("types", Q.SchoolTypesWithMinimalFields().SelectCode().CountSchoolsAs("count"), false)
    .OrderByIdAscending().Limit(2)
    .Comment("Facet only matched School types").Purpose("Compare zero and matched buckets")
    .ExecuteForListAsync(context);
Report("empty-facets", new { includeAll = allRows.Facet("types")!.ToDictionary(r => Text(r["code"]), r => Number(r["count"])),
    matchedOnly = matched.Facet("types")!.ToDictionary(r => Text(r["code"]), r => Number(r["count"])),
    platforms = allRows.Facet("platforms")!.ToDictionary(r => Text(r["name"]), r => Number(r["count"])),
    rows = allRows.Select(s => E.School(s).Name().Eval()) });
```

## Positive, negative and nested relation predicates {#relation-predicates}

Matching PRIMARY yields North, Riverside and West; excluding it yields Hill and Lakeside. A two-level School → SchoolType → Platform predicate returns the same three primary Schools. Predicates do not require loading the relation.

```csharp
var matching = await Q.SchoolsWithMinimalFields().SelectName()
    .WithSchoolTypeMatching(Q.SchoolTypesWithMinimalFields().WithCodeIs("PRIMARY"))
    .OrderByNameAscending().Limit(10).Comment("Match School type by child request")
    .Purpose("Verify relation predicate semantics").ExecuteForListAsync(context);
var excluding = await Q.SchoolsWithMinimalFields().SelectName()
    .WithoutSchoolTypeMatching(Q.SchoolTypesWithMinimalFields().WithCodeIs("PRIMARY"))
    .OrderByNameAscending().Limit(10).Comment("Exclude School type by child request")
    .Purpose("Verify negative relation predicates").ExecuteForListAsync(context);
var nested = await Q.SchoolsWithMinimalFields().SelectName()
    .WithSchoolTypeMatching(Q.SchoolTypesWithMinimalFields().WithCodeIs("PRIMARY")
        .WithPlatformMatching(Q.PlatformsWithMinimalFields().WithNameIs("Campus Learning Platform")))
    .OrderByNameAscending().Limit(10).Comment("Match School through type and platform")
    .Purpose("Verify two-level relation predicates").ExecuteForListAsync(context);
Report("relation-predicates", new { matching = matching.Select(s => E.School(s).Name().Eval()),
    excluding = excluding.Select(s => E.School(s).Name().Eval()), nested = nested.Select(s => E.School(s).Name().Eval()) });
```

## Filtered children and an empty parent bucket {#filtered-children}

Select only inactive child Schools. Both SchoolType parents remain present: PRIMARY has a loaded empty list and SECONDARY contains Hill. Filtering a selected child list must not filter out its parent.

```csharp
var types = await Q.SchoolTypesWithMinimalFields().SelectCode()
    .SelectSchoolListWith(Q.SchoolsWithMinimalFields().SelectName().WhichAreNotActive()
        .OrderByStudentCapacityDescending().OrderByIdAscending().Limit(2))
    .OrderByCodeAscending().Limit(10)
    .Comment("Load inactive Schools for each type").Purpose("Preserve parents with empty child lists")
    .ExecuteForListAsync(context);
Report("filtered-children", types.ToDictionary(t => E.SchoolType(t).Code().Eval()!, t =>
    Enumerable.Range(0, E.SchoolType(t).SchoolList().Size().Eval())
        .Select(i => E.SchoolType(t).SchoolList().Get(i).Name().Eval()).ToArray()));
```

## Filtered aggregates {#filtered-groups}

Active Schools with capacity at least 500 produce PRIMARY: count 2, sum 1300, average 650; SECONDARY: count 1, sum 1200, average 1200. The aggregate request carries the filters itself.

```csharp
var groups = await Q.Schools().WhichAreActive().WithStudentCapacityGreaterThanOrEqualTo(500).GroupBySchoolType().CountAs("count")
    .SumStudentCapacityAs("total").AvgStudentCapacityAs("average").Limit(10)
    .Comment("Aggregate active Schools with capacity at least 500").Purpose("Verify provider aggregation")
    .ExecuteForRowsAsync(context);
Report("filtered-groups", groups.Rows.Select(r => new { type = Number(r["school_type"]), count = Number(r["count"]),
    total = Number(r["total"]), average = Number(r["average"]) }));
```

## Reject blank query intent {#blank-intent}

Separate bounded queries supply a blank comment or a blank purpose. Both must reject execution with an intent-related diagnostic; a successful query or an unrelated error fails this case.

```csharp
var rejected = new List<bool>();
foreach (var (comment, purpose) in new[] {(" ", "Verify blank comment rejection"), ("Check blank purpose rejection", " ")}) {
    var denied = false;
    try { await Q.SchoolsWithMinimalFields().Limit(1).Comment(comment).Purpose(purpose).ExecuteForListAsync(context); }
    catch (Exception error) when (new[] {"comment", "purpose", "intent"}.Any(word => error.ToString().Contains(word, StringComparison.OrdinalIgnoreCase))) { denied = true; }
    rejected.Add(denied);
}
Report("blank-intent", new { blankComment = rejected[0], blankPurpose = rejected[1] });
```

## Group analytics after deletion {#deleted-groups}

After Riverside is updated and Hill is deleted, PRIMARY has count 3 and sum 1750; SECONDARY has count 1 and sum 1200. Tombstones must not inflate ordinary aggregates.

```csharp
var groups = await Q.Schools().GroupBySchoolType().CountAs("count")
    .SumStudentCapacityAs("total").AvgStudentCapacityAs("average").Limit(10)
    .Comment("Aggregate surviving Schools after deletion").Purpose("Verify provider aggregation")
    .ExecuteForRowsAsync(context);
Report("deleted-groups", groups.Rows.Select(r => new { type = Number(r["school_type"]), count = Number(r["count"]),
    total = Number(r["total"]), average = Number(r["average"]) }));
```

## Relation metrics after deletion {#deleted-metrics}

SchoolType relation counts and sums must agree with the surviving School rows: PRIMARY 3/1750, SECONDARY 1/1200.

```csharp
var cards = await Q.SchoolTypesWithMinimalFields().SelectCode().CountSchoolsAs("count")
    .SumStudentCapacityOfSchoolsAs("total", Q.Schools()).OrderByCodeAscending().Limit(10)
    .Comment("Calculate relation metrics after School deletion").Purpose("Verify provider relation aggregation")
    .ExecuteForRowsAsync(context);
Report("deleted-metrics", cards.Rows.ToDictionary(r => Text(r["code"]),
    r => new { count = Number(r["count"]), total = Number(r["total"]) }));
```

## Facet totals after deletion {#deleted-facets}

Ordinary type Facets count PRIMARY: 3 and SECONDARY: 1; platform count is 4. The two-row page is Lakeside then Riverside, so facet totals must ignore the page limit and exclude the tombstone.

```csharp
var allRows = await Q.SchoolsWithMinimalFields().SelectName()
    .FacetBySchoolTypeAs("types", Q.SchoolTypesWithMinimalFields().SelectCode().CountSchoolsAs("count"), true)
    .FacetByPlatformAs("platforms", Q.PlatformsWithMinimalFields().SelectName().CountSchoolsAs("count"), false)
    .OrderByStudentCapacityDescending().OrderByIdAscending().Limit(2)
    .Comment("Facet the matching School set").Purpose("Compare zero and matched buckets")
    .ExecuteForListAsync(context);
var matched = await Q.SchoolsWithMinimalFields().SelectName()
    .FacetBySchoolTypeAs("types", Q.SchoolTypesWithMinimalFields().SelectCode().CountSchoolsAs("count"), false)
    .OrderByStudentCapacityDescending().OrderByIdAscending().Limit(2)
    .Comment("Facet only matched School types").Purpose("Compare zero and matched buckets")
    .ExecuteForListAsync(context);
Report("deleted-facets", new { includeAll = allRows.Facet("types")!.ToDictionary(r => Text(r["code"]), r => Number(r["count"])),
    matchedOnly = matched.Facet("types")!.ToDictionary(r => Text(r["code"]), r => Number(r["count"])),
    platforms = allRows.Facet("platforms")!.ToDictionary(r => Text(r["name"]), r => Number(r["count"])),
    rows = allRows.Select(s => E.School(s).Name().Eval()) });
```

## Ordinary children after deletion {#deleted-children}

After restart, PRIMARY returns Riverside and West; SECONDARY returns only Lakeside. A deleted child cannot appear in an ordinary selected relation.

```csharp
var types = await Q.SchoolTypesWithMinimalFields().SelectCode()
    .SelectSchoolListWith(Q.SchoolsWithMinimalFields().SelectName()
        .OrderByStudentCapacityDescending().OrderByIdAscending().Limit(2))
    .OrderByCodeAscending().Limit(10)
    .Comment("Load surviving Schools for each type").Purpose("Exclude tombstones from ordinary child lists")
    .ExecuteForListAsync(context);
Report("deleted-children", types.ToDictionary(t => E.SchoolType(t).Code().Eval()!, t =>
    Enumerable.Range(0, E.SchoolType(t).SchoolList().Size().Eval())
        .Select(i => E.SchoolType(t).SchoolList().Get(i).Name().Eval()).ToArray()));
```

## Deleted-only children preserve live parents {#deleted-child-tombstones}

Explicit deleted-only child selection yields an empty PRIMARY list and Hill under SECONDARY. Both live parents remain visible; the child version filter cannot change parent visibility.

```csharp
var types = await Q.SchoolTypesWithMinimalFields().SelectCode()
    .SelectSchoolListWith(Q.SchoolsWithMinimalFields().SelectName().DeletedRowsOnly()
        .OrderByStudentCapacityDescending().OrderByIdAscending().Limit(2))
    .OrderByCodeAscending().Limit(10)
    .Comment("Load retired Schools for each live type").Purpose("Keep child deletion scope separate from parent visibility")
    .ExecuteForListAsync(context);
Report("deleted-child-tombstones", types.ToDictionary(t => E.SchoolType(t).Code().Eval()!, t =>
    Enumerable.Range(0, E.SchoolType(t).SchoolList().Size().Eval())
        .Select(i => E.SchoolType(t).SchoolList().Get(i).Name().Eval()).ToArray()));
```

## Continuous pages in ascending ID order {#continuous-ascending}

Read offsets 0, 2 and 4 in one trusted context. The first page uses OFFSET; the next two report CURSOR_SEEK without duplicates or omissions.

```csharp
var pages = new List<object>(); var plans = new List<object>();
var totals = new List<object>(); var observedCounts = new List<object>();
foreach (var (offset, threshold) in new[] { (0, 0), (2, 0), (4, 0) }) {
    var page = await Q.SchoolsWithMinimalFields().SelectName().WithStudentCapacityGreaterThanOrEqualTo(threshold)
        .OrderByIdAscending().Offset(offset).Limit(2).OptimizeForContinuousPageFetchWith("continuous-ascending", 60)
        .Comment("Browse School pagination").Purpose("Verify continuous-ascending").ExecuteForListAsync(context);
    pages.Add(page.Select(s => E.School(s).Name().Eval()).ToArray()); plans.Add(context.ContinuousPagePlan);

}
Report("continuous-ascending", new {pages, plans});
```

## Continuous pages in descending ID order {#continuous-descending}

Traverse the same five Schools in reverse ID order and observe two CURSOR_SEEK plans.

```csharp
var pages = new List<object>(); var plans = new List<object>();
var totals = new List<object>(); var observedCounts = new List<object>();
foreach (var (offset, threshold) in new[] { (0, 0), (2, 0), (4, 0) }) {
    var page = await Q.SchoolsWithMinimalFields().SelectName().WithStudentCapacityGreaterThanOrEqualTo(threshold)
        .OrderByIdDescending().Offset(offset).Limit(2).OptimizeForContinuousPageFetchWith("continuous-descending", 60)
        .Comment("Browse School pagination").Purpose("Verify continuous-descending").ExecuteForListAsync(context);
    pages.Add(page.Select(s => E.School(s).Name().Eval()).ToArray()); plans.Add(context.ContinuousPagePlan);

}
Report("continuous-descending", new {pages, plans});
```

## Continuous cursor miss and recovery {#continuous-cache-miss}

Start at offset 2 without a cursor: observe CACHE_MISS, then reuse its boundary at offset 4.

```csharp
var pages = new List<object>(); var plans = new List<object>();
var totals = new List<object>(); var observedCounts = new List<object>();
foreach (var (offset, threshold) in new[] { (2, 0), (4, 0) }) {
    var page = await Q.SchoolsWithMinimalFields().SelectName().WithStudentCapacityGreaterThanOrEqualTo(threshold)
        .OrderByIdAscending().Offset(offset).Limit(2).OptimizeForContinuousPageFetchWith("continuous-cache-miss", 60)
        .Comment("Browse School pagination").Purpose("Verify continuous-cache-miss").ExecuteForListAsync(context);
    pages.Add(page.Select(s => E.School(s).Name().Eval()).ToArray()); plans.Add(context.ContinuousPagePlan);

}
Report("continuous-cache-miss", new {pages, plans});
```

## Retained ID-set random page jumps {#id-set-jump}

Build at offset 4, then jump to 0, 2 and 6. Preserve capacity/name/ID order, exact total 5 and ID_SET_HIT even for the empty tail.

```csharp
var pages = new List<object>(); var plans = new List<object>();
var totals = new List<object>(); var observedCounts = new List<object>();
foreach (var (offset, threshold) in new[] { (4, 0), (0, 0), (2, 0), (6, 0) }) {
    var page = await Q.SchoolsWithMinimalFields().SelectName().WithStudentCapacityGreaterThanOrEqualTo(threshold)
        .OrderByStudentCapacityDescending().OrderByNameAscending().OrderByIdAscending().Offset(offset).Limit(2).OptimizePaginationWithIdSet("id-set-jump", 60, 100).Count()
        .Comment("Browse School pagination").Purpose("Verify id-set-jump").ExecuteForListAsync(context);
    pages.Add(page.Select(s => E.School(s).Name().Eval()).ToArray()); plans.Add(context.IdSetPlan);
    totals.Add(page.TotalCount!); observedCounts.Add(context.IdSetCount!);
}
Report("id-set-jump", new {pages, plans, totals, observedCounts});
```

## Retained empty ID set {#id-set-empty}

Run the same unmatched predicate twice. Retain the empty set, report total 0 and transition from ID_SET_BUILD to ID_SET_HIT.

```csharp
var pages = new List<object>(); var plans = new List<object>();
var totals = new List<object>(); var observedCounts = new List<object>();
foreach (var (offset, threshold) in new[] { (0, 100000), (2, 100000) }) {
    var page = await Q.SchoolsWithMinimalFields().SelectName().WithStudentCapacityGreaterThanOrEqualTo(threshold)
        .OrderByStudentCapacityDescending().OrderByNameAscending().OrderByIdAscending().Offset(offset).Limit(2).OptimizePaginationWithIdSet("id-set-empty", 60, 100).Count()
        .Comment("Browse School pagination").Purpose("Verify id-set-empty").ExecuteForListAsync(context);
    pages.Add(page.Select(s => E.School(s).Name().Eval()).ToArray()); plans.Add(context.IdSetPlan);
    totals.Add(page.TotalCount!); observedCounts.Add(context.IdSetCount!);
}
Report("id-set-empty", new {pages, plans, totals, observedCounts});
```

## ID-set safety-limit fallback {#id-set-overflow}

Set maxIds to 3 for five matching Schools. Observe LIMIT_EXCEEDED with a retained-count lower bound of 4; ordinary counted pagination still returns the correct page and exact total 5.

```csharp
var pages = new List<object>(); var plans = new List<object>();
var totals = new List<object>(); var observedCounts = new List<object>();
foreach (var (offset, threshold) in new[] { (2, 0) }) {
    var page = await Q.SchoolsWithMinimalFields().SelectName().WithStudentCapacityGreaterThanOrEqualTo(threshold)
        .OrderByStudentCapacityDescending().OrderByNameAscending().OrderByIdAscending().Offset(offset).Limit(2).OptimizePaginationWithIdSet("id-set-overflow", 60, 3).Count()
        .Comment("Browse School pagination").Purpose("Verify id-set-overflow").ExecuteForListAsync(context);
    pages.Add(page.Select(s => E.School(s).Name().Eval()).ToArray()); plans.Add(context.IdSetPlan);
    totals.Add(page.TotalCount!); observedCounts.Add(context.IdSetCount!);
}
Report("id-set-overflow", new {pages, plans, totals, observedCounts});
```

## ID-set predicate isolation {#id-set-isolation}

Use one namespace with capacity thresholds 500, 1000 and 500. Distinct predicates build separate sets; returning to 500 hits its original set with exact total 4.

```csharp
var pages = new List<object>(); var plans = new List<object>();
var totals = new List<object>(); var observedCounts = new List<object>();
foreach (var (offset, threshold) in new[] { (0, 500), (0, 1000), (0, 500) }) {
    var page = await Q.SchoolsWithMinimalFields().SelectName().WithStudentCapacityGreaterThanOrEqualTo(threshold)
        .OrderByStudentCapacityDescending().OrderByNameAscending().OrderByIdAscending().Offset(offset).Limit(2).OptimizePaginationWithIdSet("id-set-isolation", 60, 100).Count()
        .Comment("Browse School pagination").Purpose("Verify id-set-isolation").ExecuteForListAsync(context);
    pages.Add(page.Select(s => E.School(s).Name().Eval()).ToArray()); plans.Add(context.IdSetPlan);
    totals.Add(page.TotalCount!); observedCounts.Add(context.IdSetCount!);
}
Report("id-set-isolation", new {pages, plans, totals, observedCounts});
```

## Atomic Platform and School commit {#transaction-commit}

The commit control changes Platform to `Transactional Campus` and Riverside to capacity 810;
both versions become 2. The runner clones the seeded database for each case.
Rust uses one typed transaction capability for both audited saves; other runtimes
save the loaded Platform graph and its School child.

```csharp
var rollback = Environment.GetEnvironmentVariable("SCHOOL_SCENARIO") == "transaction-rollback";
var root = await Q.Platforms().SelectSchoolListWith(Q.Schools().WithNameIs("Riverside Primary School").Limit(2))
    .Limit(2).Comment("Load the Platform and School transaction graph").Purpose("Verify atomic graph writes").ExecuteForOneAsync(context)
    ?? throw new Exception("Missing Platform");
var child = root.SchoolList[0];
if (rollback) { var winner = await Load("Riverside Primary School"); winner.UpdateStudentCapacity(801);
    await winner.AuditAs("Advance School before the stale graph").SaveAsync(context); }
root.UpdateName("Transactional Campus"); child.UpdateStudentCapacity(810);
Console.WriteLine("SCHOOL_GRAPH_ATTEMPT");
var rejected = false;
try { await root.AuditAs("Revise Platform and School atomically").SaveAsync(context); }
catch (Exception error) when (rollback && new[] {"version", "optimistic", "conflict", "stale", "authoritative persisted state"}.Any(w => error.ToString().Contains(w, StringComparison.OrdinalIgnoreCase))) { rejected = true; }
Report(Environment.GetEnvironmentVariable("SCHOOL_SCENARIO")!, new {rejected});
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

```csharp
var target = Environment.GetEnvironmentVariable("SCHOOL_TARGET")!;
var worker = Environment.GetEnvironmentVariable("SCHOOL_WORKER")!;
var barrier = Environment.GetEnvironmentVariable("SCHOOL_BARRIER")!;
var row = await Load(target); var observedVersion = E.School(row).Version().Eval();
File.WriteAllText(Path.Combine(barrier, worker + ".ready"), JsonSerializer.Serialize(new {observedVersion}));
var timeout = System.Diagnostics.Stopwatch.StartNew();
while (!File.Exists(Path.Combine(barrier, "release"))) { if (timeout.Elapsed.TotalSeconds > 30) throw new Exception("Barrier timeout"); await Task.Delay(10); }
row.UpdateStudentCapacity(worker == "a" ? 811 : 822);
var outcome = "committed"; var conflictReason = "";
try { await row.AuditAs("Concurrent School capacity revision").SaveAsync(context); }
catch (Exception error) when (new[] {"version", "optimistic", "conflict", "stale", "authoritative persisted state"}.Any(w => error.ToString().Contains(w, StringComparison.OrdinalIgnoreCase))) { outcome = "conflict"; conflictReason = error.ToString(); }
Console.WriteLine("SCHOOL_WORKER " + JsonSerializer.Serialize(new {worker, target, observedVersion, outcome, conflictReason}));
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
