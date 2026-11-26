---
title: Rust Advanced Data Operations
description: Executable School multi-entity rollback, synchronized concurrent writes, continuous and retained-ID pagination, paging boundaries, nested predicates, empty results, filtered children, analytics and deletion checks for Rust.
---

# Rust Advanced Data Operations

**2026-10-27: 34/34 scenario assertions and all eight baseline SQLite checkpoints plus four isolated mutation databases PASS on the qualified workspace runtime — RELEASE PENDING.**

[Shared School model](/examples/school/model.xml), [five-school fixture](/examples/school/advanced/fixture.json), [expected results](/examples/school/advanced/expectations.json), [coverage priorities](/docs/core/getting-started/school-advanced-scenarios#coverage-priorities), and [dated receipt](/examples/school/advanced/verification-transactions-2026-10-27.json).

The excerpts below are synchronized from the [complete executable application](/examples/school/advanced/rust/main.rs).
Its imports, composition root and result-reporting helpers are in that file.
Follow the [shared setup and evidence contract](/docs/core/getting-started/school-advanced-scenarios)
before adapting these calls. Request current entity/action Assist, then scoped field
Assist; keep generated domain libraries unchanged.

Grouped queries use `execute_for_rows`. Relation metrics use `execute_for_list` and underscore-prefixed aliases (`_count`, `_total`) through the public `Entity::dynamic_property` accessor. For multi-entity writes use the native typed transaction scope and its `save_audited` method for both entities. Saving a parent does not flush a changed child clone. The cursor miss observation fix is **WORKSPACE PASS — RELEASE PENDING**.

Run from the site checkout with the native prerequisites in the
[seven-runtime baseline](/docs/core/getting-started/school-seven-runtimes):

```bash
node scripts/school-examples.mjs --suite advanced --language rust --rust-runtime ../teaql-rs-pagination
```

## Filtered pagination {#pagination}

Active schools with capacity at least 500 have total 3. Offset 1, limit 2 returns Riverside then West.

```rust
let page = Q::schools_minimal().select_name().which_are_active().with_student_capacity_greater_than_or_equal_to(500)
    .order_by_student_capacity_desc().order_by_id_asc().offset(1, 2).count()
    .comment("Page active schools by capacity").purpose("Review the School directory").execute_for_list(&context).await?;
report("pagination", json!({"names": names(&page), "total": page.total_count.expect("Missing filtered total")}));
```

## Two loaded relations {#relations}

Riverside resolves to PRIMARY and Campus Learning Platform through selected child requests.

```rust
let rows = Q::schools_minimal().select_name().with_name_is("Riverside Primary School")
    .select_school_type_with(Q::school_types_minimal().select_code())
    .select_platform_with(Q::platforms_minimal().select_name()).limit(2)
    .comment("Load School type and platform").purpose("Review loaded School relations").execute_for_list(&context).await?;
assert_eq!(rows.data.len(), 1);
let one = &rows.data[0];
report("relations", json!({"school": E::school(one).get_name().eval().unwrap(),
    "type": E::school_type(E::school(one).get_school_type().eval().unwrap()).get_code().eval().unwrap(),
    "platform": E::platform(E::school(one).get_platform().eval().unwrap()).get_name().eval().unwrap()}));
```

## Grouped analytics {#groups}

PRIMARY: count 3, sum 1600, average 533.3333333333334; SECONDARY: count 2, sum 1700, average 850.

```rust
let groups = Q::schools().group_by_school_type_as("type").count_as("count")
    .sum_student_capacity_as("total").avg_student_capacity_as("average").limit(10)
    .comment("Group School capacity by type").purpose("Verify provider aggregation").execute_for_rows(&context).await?;
report("groups", json!(groups.data.iter().map(|r| json!({"type": number(r, "type"), "count": number(r, "count"),
    "total": number(r, "total"), "average": number(r, "average")})).collect::<Vec<_>>()));
```

## Relation metrics {#relation-metrics}

SchoolType parents return the same counts and sums without loading their child lists.

```rust
let cards = Q::school_types_minimal().select_code().count_schools_as("_count")
    .sum_student_capacity_of_schools_as("_total", Q::schools()).order_by_code_asc().limit(10)
    .comment("Calculate SchoolType relation metrics").purpose("Verify provider relation aggregation").execute_for_list(&context).await?;
report("relation-metrics", Json::Object(cards.data.iter().map(|r| (E::school_type(r).get_code().eval().unwrap(), json!({
    "count": r.dynamic_property("_count").and_then(|v| v.try_f64()).expect("Missing relation count"),
    "total": r.dynamic_property("_total").and_then(|v| v.try_f64()).expect("Missing relation total")
}))).collect()));
```

## Two Facets and zero buckets {#facets}

Filtering to Riverside yields PRIMARY: 1 and SECONDARY: 0 with include-all, only PRIMARY: 1 with matched-only, and platform count 1.

```rust
let mut results = Vec::new();
for include_all in [true, false] {
    let rows = Q::schools_minimal().select_name().with_name_is("Riverside Primary School")
        .facet_by_school_type_as_with_options("types", Q::school_types_minimal().select_code().count_schools_as("count"), include_all)
        .facet_by_platform_as_with_options("platforms", Q::platforms_minimal().select_name().count_schools_as("count"), false)
        .order_by_id_asc().limit(2).comment("Facet the matching School set").purpose("Compare zero and matched buckets")
        .execute_for_list(&context).await?;
    results.push(rows);
}
report("facets", json!({"includeAll": buckets(&results[0], "types", "code"), "matchedOnly": buckets(&results[1], "types", "code"),
    "platforms": buckets(&results[0], "platforms", "name"), "rows": names(&results[0])}));
```

## Top-N for two parents {#top-n}

PRIMARY returns Riverside and West; SECONDARY returns Lakeside and Hill. The child limit applies independently to each parent.

```rust
let types = Q::school_types_minimal().select_code()
    .select_school_list_with(Q::schools_minimal().select_name().order_by_student_capacity_desc().order_by_id_asc().limit(2))
    .order_by_code_asc().limit(10).comment("Load the two largest schools for each type").purpose("Verify Top-N across two parents")
    .execute_for_list(&context).await?;
report("top-n", Json::Object(types.data.iter().map(|t| (E::school_type(t).get_code().eval().unwrap(), json!(
    (0..E::school_type(t).get_school_list().size().eval().unwrap()).map(|i|
        E::school_type(t).get_school_list().get(i).get_name().eval().unwrap()).collect::<Vec<_>>()
))).collect()));
```

## Multiple pages and stable ties {#page-boundaries}

Traverse all five Schools with page size 2 and a final empty page. Capacity descending, name ascending and ID ascending order the two capacity-500 rows as Hill then West. Every page, including the empty tail, reports total 5. This is offset paging, not a continuous cursor.

```rust
let mut pages = Vec::new(); let mut totals = Vec::new();
for offset in [0, 2, 4, 6] {
    let page = Q::schools_minimal().select_name()
        .order_by_student_capacity_desc().order_by_name_asc().order_by_id_asc().offset(offset, 2).count()
        .comment("Traverse School pages including an empty tail").purpose("Verify stable page boundaries")
        .execute_for_list(&context).await?;
    pages.push(names(&page)); totals.push(page.total_count.expect("Missing filtered total"));
}
report("page-boundaries", json!({"pages": pages, "totals": totals}));
```

## No-match page {#empty-page}

A filter matching no School returns an empty page and exact total 0, even with a nonzero offset.

```rust
let page = Q::schools_minimal().select_name().with_name_is("No such School")
    .order_by_student_capacity_desc().order_by_id_asc().offset(1, 2).count()
    .comment("Read a School filter with no matches").purpose("Verify empty page count").execute_for_list(&context).await?;
report("empty-page", json!({"names": names(&page), "total": page.total_count.expect("Missing filtered total")}));
```

## Facets with no matching rows {#empty-facets}

A no-match query retains both zero-count SchoolType buckets with include-all. Matched-only type and platform Facets are empty, and the result page is empty.

```rust
let mut results = Vec::new();
for include_all in [true, false] {
    let rows = Q::schools_minimal().select_name().with_name_is("No such School")
        .facet_by_school_type_as_with_options("types", Q::school_types_minimal().select_code().count_schools_as("count"), include_all)
        .facet_by_platform_as_with_options("platforms", Q::platforms_minimal().select_name().count_schools_as("count"), false)
        .order_by_id_asc().limit(2).comment("Facet the matching School set").purpose("Compare zero and matched buckets")
        .execute_for_list(&context).await?;
    results.push(rows);
}
report("empty-facets", json!({"includeAll": buckets(&results[0], "types", "code"), "matchedOnly": buckets(&results[1], "types", "code"),
    "platforms": buckets(&results[0], "platforms", "name"), "rows": names(&results[0])}));
```

## Positive, negative and nested relation predicates {#relation-predicates}

Matching PRIMARY yields North, Riverside and West; excluding it yields Hill and Lakeside. A two-level School → SchoolType → Platform predicate returns the same three primary Schools. Predicates do not require loading the relation.

```rust
let matching = Q::schools_minimal().select_name()
    .with_school_type_matching(Q::school_types_minimal().with_code_is("PRIMARY"))
    .order_by_name_asc().limit(10).comment("Match School type by child request")
    .purpose("Verify relation predicate semantics").execute_for_list(&context).await?;
let excluding = Q::schools_minimal().select_name()
    .without_school_type_matching(Q::school_types_minimal().with_code_is("PRIMARY"))
    .order_by_name_asc().limit(10).comment("Exclude School type by child request")
    .purpose("Verify negative relation predicates").execute_for_list(&context).await?;
let nested = Q::schools_minimal().select_name()
    .with_school_type_matching(Q::school_types_minimal().with_code_is("PRIMARY")
        .with_platform_matching(Q::platforms_minimal().with_name_is("Campus Learning Platform")))
    .order_by_name_asc().limit(10).comment("Match School through type and platform")
    .purpose("Verify two-level relation predicates").execute_for_list(&context).await?;
report("relation-predicates", json!({"matching": names(&matching), "excluding": names(&excluding), "nested": names(&nested)}));
```

## Filtered children and an empty parent bucket {#filtered-children}

Select only inactive child Schools. Both SchoolType parents remain present: PRIMARY has a loaded empty list and SECONDARY contains Hill. Filtering a selected child list must not filter out its parent.

```rust
let types = Q::school_types_minimal().select_code()
    .select_school_list_with(Q::schools_minimal().select_name().which_are_not_active().order_by_student_capacity_desc().order_by_id_asc().limit(2))
    .order_by_code_asc().limit(10).comment("Load inactive Schools for each type").purpose("Preserve parents with empty child lists")
    .execute_for_list(&context).await?;
report("filtered-children", Json::Object(types.data.iter().map(|t| (E::school_type(t).get_code().eval().unwrap(), json!(
    (0..E::school_type(t).get_school_list().size().eval().unwrap()).map(|i|
        E::school_type(t).get_school_list().get(i).get_name().eval().unwrap()).collect::<Vec<_>>()
))).collect()));
```

## Filtered aggregates {#filtered-groups}

Active Schools with capacity at least 500 produce PRIMARY: count 2, sum 1300, average 650; SECONDARY: count 1, sum 1200, average 1200. The aggregate request carries the filters itself.

```rust
let groups = Q::schools().which_are_active().with_student_capacity_greater_than_or_equal_to(500).group_by_school_type_as("type").count_as("count")
    .sum_student_capacity_as("total").avg_student_capacity_as("average").limit(10)
    .comment("Aggregate active Schools with capacity at least 500").purpose("Verify provider aggregation").execute_for_rows(&context).await?;
report("filtered-groups", json!(groups.data.iter().map(|r| json!({"type": number(r, "type"), "count": number(r, "count"),
    "total": number(r, "total"), "average": number(r, "average")})).collect::<Vec<_>>()));
```

## Reject blank query intent {#blank-intent}

Separate bounded queries supply a blank comment or a blank purpose. Both must reject execution with an intent-related diagnostic; a successful query or an unrelated error fails this case.

```rust
let mut rejected = Vec::new();
for (comment, purpose) in [(" ", "Verify blank comment rejection"), ("Check blank purpose rejection", " ")] {
    // Generated Rust intent validation may panic when the future is polled.
    // A task boundary catches that rejection without hiding unrelated errors.
    let outcome = tokio::spawn(async move {
        let context = service_runtime_from_env().await.map_err(|e| e.to_string())?;
        Q::schools_minimal().limit(1).comment(comment).purpose(purpose)
            .execute_for_list(&context).await.map(|_| ()).map_err(|e| e.to_string())
    }).await;
    let message = match outcome {
        Ok(result) => result.err(),
        Err(error) if error.is_panic() => {
            let payload = error.into_panic();
            Some(payload.downcast_ref::<String>().cloned()
                .or_else(|| payload.downcast_ref::<&str>().map(|v| v.to_string())).expect("Unexpected panic payload"))
        },
        Err(error) => return Err(error.into()),
    };
    if let Some(text) = &message {
        assert!(["comment", "purpose", "intent"].iter().any(|word| text.to_lowercase().contains(word)), "{text}");
    }
    rejected.push(message.is_some());
}
report("blank-intent", json!({"blankComment": rejected[0], "blankPurpose": rejected[1]}));
```

## Group analytics after deletion {#deleted-groups}

After Riverside is updated and Hill is deleted, PRIMARY has count 3 and sum 1750; SECONDARY has count 1 and sum 1200. Tombstones must not inflate ordinary aggregates.

```rust
let groups = Q::schools().group_by_school_type_as("type").count_as("count")
    .sum_student_capacity_as("total").avg_student_capacity_as("average").limit(10)
    .comment("Aggregate surviving Schools after deletion").purpose("Verify provider aggregation").execute_for_rows(&context).await?;
report("deleted-groups", json!(groups.data.iter().map(|r| json!({"type": number(r, "type"), "count": number(r, "count"),
    "total": number(r, "total"), "average": number(r, "average")})).collect::<Vec<_>>()));
```

## Relation metrics after deletion {#deleted-metrics}

SchoolType relation counts and sums must agree with the surviving School rows: PRIMARY 3/1750, SECONDARY 1/1200.

```rust
let cards = Q::school_types_minimal().select_code().count_schools_as("_count")
    .sum_student_capacity_of_schools_as("_total", Q::schools()).order_by_code_asc().limit(10)
    .comment("Calculate relation metrics after School deletion").purpose("Verify provider relation aggregation").execute_for_list(&context).await?;
report("deleted-metrics", Json::Object(cards.data.iter().map(|r| (E::school_type(r).get_code().eval().unwrap(), json!({
    "count": r.dynamic_property("_count").and_then(|v| v.try_f64()).expect("Missing relation count"),
    "total": r.dynamic_property("_total").and_then(|v| v.try_f64()).expect("Missing relation total")
}))).collect()));
```

## Facet totals after deletion {#deleted-facets}

Ordinary type Facets count PRIMARY: 3 and SECONDARY: 1; platform count is 4. The two-row page is Lakeside then Riverside, so facet totals must ignore the page limit and exclude the tombstone.

```rust
let mut results = Vec::new();
for include_all in [true, false] {
    let rows = Q::schools_minimal().select_name()
        .facet_by_school_type_as_with_options("types", Q::school_types_minimal().select_code().count_schools_as("count"), include_all)
        .facet_by_platform_as_with_options("platforms", Q::platforms_minimal().select_name().count_schools_as("count"), false)
        .order_by_student_capacity_desc().order_by_id_asc().limit(2).comment("Facet the matching School set").purpose("Compare zero and matched buckets")
        .execute_for_list(&context).await?;
    results.push(rows);
}
report("deleted-facets", json!({"includeAll": buckets(&results[0], "types", "code"), "matchedOnly": buckets(&results[1], "types", "code"),
    "platforms": buckets(&results[0], "platforms", "name"), "rows": names(&results[0])}));
```

## Ordinary children after deletion {#deleted-children}

After restart, PRIMARY returns Riverside and West; SECONDARY returns only Lakeside. A deleted child cannot appear in an ordinary selected relation.

```rust
let types = Q::school_types_minimal().select_code()
    .select_school_list_with(Q::schools_minimal().select_name().order_by_student_capacity_desc().order_by_id_asc().limit(2))
    .order_by_code_asc().limit(10).comment("Load surviving Schools for each type").purpose("Exclude tombstones from ordinary child lists")
    .execute_for_list(&context).await?;
report("deleted-children", Json::Object(types.data.iter().map(|t| (E::school_type(t).get_code().eval().unwrap(), json!(
    (0..E::school_type(t).get_school_list().size().eval().unwrap()).map(|i|
        E::school_type(t).get_school_list().get(i).get_name().eval().unwrap()).collect::<Vec<_>>()
))).collect()));
```

## Deleted-only children preserve live parents {#deleted-child-tombstones}

Explicit deleted-only child selection yields an empty PRIMARY list and Hill under SECONDARY. Both live parents remain visible; the child version filter cannot change parent visibility.

```rust
let types = Q::school_types_minimal().select_code()
    .select_school_list_with(Q::schools_minimal().select_name().deleted_rows_only().order_by_student_capacity_desc().order_by_id_asc().limit(2))
    .order_by_code_asc().limit(10).comment("Load retired Schools for each live type").purpose("Keep child deletion scope separate from parent visibility")
    .execute_for_list(&context).await?;
report("deleted-child-tombstones", Json::Object(types.data.iter().map(|t| (E::school_type(t).get_code().eval().unwrap(), json!(
    (0..E::school_type(t).get_school_list().size().eval().unwrap()).map(|i|
        E::school_type(t).get_school_list().get(i).get_name().eval().unwrap()).collect::<Vec<_>>()
))).collect()));
```

## Continuous pages in ascending ID order {#continuous-ascending}

Read offsets 0, 2 and 4 in one trusted context. The first page uses OFFSET; the next two report CURSOR_SEEK without duplicates or omissions.

```rust
let mut pages = Vec::new(); let mut plans = Vec::new();

for (offset, threshold) in [(0, 0), (2, 0), (4, 0)] {
    let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
        .order_by_id_asc().offset(offset, 2).optimize_for_continuous_page_fetch_with("continuous-ascending", 60)
        .comment("Browse School pagination").purpose("Verify continuous-ascending").execute_for_list(&context).await?;
    pages.push(names(&page)); plans.push(context.continuous_page_plan().expect("Missing pagination plan"));

}
report("continuous-ascending", json!({"pages": pages, "plans": plans}));
```

## Continuous pages in descending ID order {#continuous-descending}

Traverse the same five Schools in reverse ID order and observe two CURSOR_SEEK plans.

```rust
let mut pages = Vec::new(); let mut plans = Vec::new();

for (offset, threshold) in [(0, 0), (2, 0), (4, 0)] {
    let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
        .order_by_id_desc().offset(offset, 2).optimize_for_continuous_page_fetch_with("continuous-descending", 60)
        .comment("Browse School pagination").purpose("Verify continuous-descending").execute_for_list(&context).await?;
    pages.push(names(&page)); plans.push(context.continuous_page_plan().expect("Missing pagination plan"));

}
report("continuous-descending", json!({"pages": pages, "plans": plans}));
```

## Continuous cursor miss and recovery {#continuous-cache-miss}

Start at offset 2 without a cursor: observe CACHE_MISS, then reuse its boundary at offset 4.

```rust
let mut pages = Vec::new(); let mut plans = Vec::new();

for (offset, threshold) in [(2, 0), (4, 0)] {
    let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
        .order_by_id_asc().offset(offset, 2).optimize_for_continuous_page_fetch_with("continuous-cache-miss", 60)
        .comment("Browse School pagination").purpose("Verify continuous-cache-miss").execute_for_list(&context).await?;
    pages.push(names(&page)); plans.push(context.continuous_page_plan().expect("Missing pagination plan"));

}
report("continuous-cache-miss", json!({"pages": pages, "plans": plans}));
```

## Retained ID-set random page jumps {#id-set-jump}

Build at offset 4, then jump to 0, 2 and 6. Preserve capacity/name/ID order, exact total 5 and ID_SET_HIT even for the empty tail.

```rust
let mut pages = Vec::new(); let mut plans = Vec::new();
let mut totals = Vec::new(); let mut observed_counts = Vec::new();
for (offset, threshold) in [(4, 0), (0, 0), (2, 0), (6, 0)] {
    let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
        .order_by_student_capacity_desc().order_by_name_asc().order_by_id_asc().offset(offset, 2).optimize_pagination_with_id_set_config("id-set-jump", 60, 100).count()
        .comment("Browse School pagination").purpose("Verify id-set-jump").execute_for_list(&context).await?;
    pages.push(names(&page)); plans.push(context.id_set_plan().expect("Missing pagination plan"));
    totals.push(page.total_count.expect("Missing total")); observed_counts.push(context.id_set_count().expect("Missing ID-set count"));
}
report("id-set-jump", json!({"pages": pages, "plans": plans, "totals": totals, "observedCounts": observed_counts}));
```

## Retained empty ID set {#id-set-empty}

Run the same unmatched predicate twice. Retain the empty set, report total 0 and transition from ID_SET_BUILD to ID_SET_HIT.

```rust
let mut pages = Vec::new(); let mut plans = Vec::new();
let mut totals = Vec::new(); let mut observed_counts = Vec::new();
for (offset, threshold) in [(0, 100000), (2, 100000)] {
    let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
        .order_by_student_capacity_desc().order_by_name_asc().order_by_id_asc().offset(offset, 2).optimize_pagination_with_id_set_config("id-set-empty", 60, 100).count()
        .comment("Browse School pagination").purpose("Verify id-set-empty").execute_for_list(&context).await?;
    pages.push(names(&page)); plans.push(context.id_set_plan().expect("Missing pagination plan"));
    totals.push(page.total_count.expect("Missing total")); observed_counts.push(context.id_set_count().expect("Missing ID-set count"));
}
report("id-set-empty", json!({"pages": pages, "plans": plans, "totals": totals, "observedCounts": observed_counts}));
```

## ID-set safety-limit fallback {#id-set-overflow}

Set maxIds to 3 for five matching Schools. Observe LIMIT_EXCEEDED with a retained-count lower bound of 4; ordinary counted pagination still returns the correct page and exact total 5.

```rust
let mut pages = Vec::new(); let mut plans = Vec::new();
let mut totals = Vec::new(); let mut observed_counts = Vec::new();
for (offset, threshold) in [(2, 0)] {
    let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
        .order_by_student_capacity_desc().order_by_name_asc().order_by_id_asc().offset(offset, 2).optimize_pagination_with_id_set_config("id-set-overflow", 60, 3).count()
        .comment("Browse School pagination").purpose("Verify id-set-overflow").execute_for_list(&context).await?;
    pages.push(names(&page)); plans.push(context.id_set_plan().expect("Missing pagination plan"));
    totals.push(page.total_count.expect("Missing total")); observed_counts.push(context.id_set_count().expect("Missing ID-set count"));
}
report("id-set-overflow", json!({"pages": pages, "plans": plans, "totals": totals, "observedCounts": observed_counts}));
```

## ID-set predicate isolation {#id-set-isolation}

Use one namespace with capacity thresholds 500, 1000 and 500. Distinct predicates build separate sets; returning to 500 hits its original set with exact total 4.

```rust
let mut pages = Vec::new(); let mut plans = Vec::new();
let mut totals = Vec::new(); let mut observed_counts = Vec::new();
for (offset, threshold) in [(0, 500), (0, 1000), (0, 500)] {
    let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
        .order_by_student_capacity_desc().order_by_name_asc().order_by_id_asc().offset(offset, 2).optimize_pagination_with_id_set_config("id-set-isolation", 60, 100).count()
        .comment("Browse School pagination").purpose("Verify id-set-isolation").execute_for_list(&context).await?;
    pages.push(names(&page)); plans.push(context.id_set_plan().expect("Missing pagination plan"));
    totals.push(page.total_count.expect("Missing total")); observed_counts.push(context.id_set_count().expect("Missing ID-set count"));
}
report("id-set-isolation", json!({"pages": pages, "plans": plans, "totals": totals, "observedCounts": observed_counts}));
```

## Atomic Platform and School commit {#transaction-commit}

The commit control changes Platform to `Transactional Campus` and Riverside to capacity 810;
both versions become 2. The runner clones the seeded database for each case.
Rust uses one typed transaction capability for both audited saves; other runtimes
save the loaded Platform graph and its School child.

```rust
let rollback = std::env::var("SCHOOL_SCENARIO")? == "transaction-rollback";
let mut root = Q::platforms()
    .limit(2).comment("Load the Platform and School transaction graph").purpose("Verify atomic graph writes").execute_for_one(&context).await?.unwrap();
let mut child = load(&context, "Riverside Primary School").await?;
if rollback { let mut winner = load(&context, "Riverside Primary School").await?; winner.update_student_capacity(801);
    winner.audit_as("Advance School before the stale graph").save(&context).await?; }
root.update_name("Transactional Campus"); child.update_student_capacity(810);
println!("SCHOOL_GRAPH_ATTEMPT");
let result = context.execute_in_transaction::<school_management_service_core::ServiceRuntimeExecutor, _, _>(|transaction| {
    Box::pin(async move {
        transaction.save_audited(root.audit_as("Revise Platform and School atomically")).await?;
        transaction.save_audited(child.audit_as("Revise Platform and School atomically")).await?;
        Ok(())
    })
}).await;
if let Err(error) = &result { let text = error.to_string().to_lowercase();
    assert!(rollback && ["version", "optimistic", "conflict", "stale"].iter().any(|w| text.contains(w)), "{error}"); }
report(&std::env::var("SCHOOL_SCENARIO")?, json!({"rejected": result.is_err()}));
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

```rust
let target = std::env::var("SCHOOL_TARGET")?; let worker = std::env::var("SCHOOL_WORKER")?;
let mut row = load(&context, &target).await?;
let observed_version = E::school(&row).get_version().eval().unwrap();
let barrier = std::path::PathBuf::from(std::env::var("SCHOOL_BARRIER")?);
std::fs::write(barrier.join(format!("{worker}.ready")), json!({"observedVersion": observed_version}).to_string())?;
let deadline = std::time::Instant::now() + std::time::Duration::from_secs(30);
while !barrier.join("release").exists() { assert!(std::time::Instant::now() < deadline, "Barrier timeout");
    tokio::time::sleep(std::time::Duration::from_millis(10)).await; }
row.update_student_capacity(if worker == "a" {811} else {822});
let result = row.audit_as("Concurrent School capacity revision").save(&context).await;
if let Err(error) = &result { let text = error.to_string().to_lowercase();
    assert!(["version", "optimistic", "conflict", "stale"].iter().any(|w| text.contains(w)), "{error}"); }
println!("SCHOOL_WORKER {}", json!({"worker": worker, "target": target, "observedVersion": observed_version,
    "conflictReason": result.as_ref().err().map(|e| e.to_string()).unwrap_or_default(),
    "outcome": if result.is_ok() {"committed"} else {"conflict"}}));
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
