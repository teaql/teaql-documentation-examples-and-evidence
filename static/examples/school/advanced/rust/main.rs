use school_management_service_core::{service_runtime_from_env, AuditedSave, E, Q, School, TeaqlRuntime};
use school_management_service_core::teaql_core::{CompactRow, Entity, SmartList};
use serde_json::{json, Value as Json};

fn report(name: &str, value: Json) { println!("SCHOOL_CASE {}", json!({"case": name, "value": value})); }
fn number(row: &CompactRow, key: &str) -> f64 { row.get(key).and_then(|v| v.try_f64()).expect("Missing numeric result") }
fn text(row: &CompactRow, key: &str) -> String { row.get(key).and_then(|v| v.try_text()).expect("Missing text result").to_string() }
fn names(rows: &SmartList<School>) -> Vec<String> { rows.data.iter().map(|s| E::school(s).get_name().eval().unwrap()).collect() }
fn buckets(rows: &SmartList<School>, name: &str, field: &str) -> Json {
    Json::Object(rows.facet(name).expect("Missing facet").data.iter().map(|r| (text(r, field), json!(number(r, "count")))).collect())
}
async fn load(context: &impl TeaqlRuntime, name: &str) -> Result<School, Box<dyn std::error::Error>> {
    Ok(Q::schools().with_name_is(name).limit(2)
        .comment("Load complete School state for mutation").purpose("Preserve optimistic version")
        .execute_for_one(context).await?.ok_or("School not found")?)
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let phase = std::env::args().nth(1).expect("Expected advanced phase");
    assert!(["bootstrap", "transaction", "worker", "seed", "query", "update", "read-update", "delete", "read-delete"].contains(&phase.as_str()));
    let context = service_runtime_from_env().await?;
    if phase != "worker" { context.ensure_schema().await?; }
    if phase == "seed" {
        let fixture: Json = serde_json::from_str(&std::fs::read_to_string(std::env::var("SCHOOL_FIXTURE")?)?)?;
        for item in fixture["schools"].as_array().unwrap() {
            let mut school = Q::schools().comment("Create an advanced School fixture row")
                .purpose("Seed advanced School scenarios").new_entity(&context);
            school.update_platform_id(1);
            if item["type"] == "PRIMARY" { school.update_school_type_to_primary(); } else { school.update_school_type_to_secondary(); }
            school.update_name(item["name"].as_str().unwrap());
            school.update_address(fixture["address"].as_str().unwrap());
            school.update_established_date(chrono::NaiveDate::parse_from_str(fixture["establishedDate"].as_str().unwrap(), "%Y-%m-%d")?);
            school.update_student_capacity(item["capacity"].as_i64().unwrap());
            school.update_active(item["active"].as_bool().unwrap());
            school.audit_as("Seed the advanced School fixture").save(&context).await?;
        }
    }

    // scenario: transaction-commit, transaction-rollback
    if phase == "transaction" {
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
    }
    // scenario: concurrent-same, concurrent-distinct
    if phase == "worker" {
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
    }

    if phase == "query" {
        // scenario: continuous-ascending
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "continuous-ascending") {
            let mut pages = Vec::new(); let mut plans = Vec::new();

            for (offset, threshold) in [(0, 0), (2, 0), (4, 0)] {
                let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
                    .order_by_id_asc().offset(offset, 2).optimize_for_continuous_page_fetch_with("continuous-ascending", 60)
                    .comment("Browse School pagination").purpose("Verify continuous-ascending").execute_for_list(&context).await?;
                pages.push(names(&page)); plans.push(context.continuous_page_plan().expect("Missing pagination plan"));

            }
            report("continuous-ascending", json!({"pages": pages, "plans": plans}));
        }
        // scenario: continuous-descending
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "continuous-descending") {
            let mut pages = Vec::new(); let mut plans = Vec::new();

            for (offset, threshold) in [(0, 0), (2, 0), (4, 0)] {
                let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
                    .order_by_id_desc().offset(offset, 2).optimize_for_continuous_page_fetch_with("continuous-descending", 60)
                    .comment("Browse School pagination").purpose("Verify continuous-descending").execute_for_list(&context).await?;
                pages.push(names(&page)); plans.push(context.continuous_page_plan().expect("Missing pagination plan"));

            }
            report("continuous-descending", json!({"pages": pages, "plans": plans}));
        }
        // scenario: continuous-cache-miss
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "continuous-cache-miss") {
            let mut pages = Vec::new(); let mut plans = Vec::new();

            for (offset, threshold) in [(2, 0), (4, 0)] {
                let page = Q::schools_minimal().select_name().with_student_capacity_greater_than_or_equal_to(threshold)
                    .order_by_id_asc().offset(offset, 2).optimize_for_continuous_page_fetch_with("continuous-cache-miss", 60)
                    .comment("Browse School pagination").purpose("Verify continuous-cache-miss").execute_for_list(&context).await?;
                pages.push(names(&page)); plans.push(context.continuous_page_plan().expect("Missing pagination plan"));

            }
            report("continuous-cache-miss", json!({"pages": pages, "plans": plans}));
        }
        // scenario: id-set-jump
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "id-set-jump") {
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
        }
        // scenario: id-set-empty
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "id-set-empty") {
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
        }
        // scenario: id-set-overflow
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "id-set-overflow") {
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
        }
        // scenario: id-set-isolation
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "id-set-isolation") {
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
        }
        // scenario: pagination
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "pagination") {
        let page = Q::schools_minimal().select_name().which_are_active().with_student_capacity_greater_than_or_equal_to(500)
            .order_by_student_capacity_desc().order_by_id_asc().offset(1, 2).count()
            .comment("Page active schools by capacity").purpose("Review the School directory").execute_for_list(&context).await?;
        report("pagination", json!({"names": names(&page), "total": page.total_count.expect("Missing filtered total")}));
        }
        // scenario: relations
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "relations") {
        let rows = Q::schools_minimal().select_name().with_name_is("Riverside Primary School")
            .select_school_type_with(Q::school_types_minimal().select_code())
            .select_platform_with(Q::platforms_minimal().select_name()).limit(2)
            .comment("Load School type and platform").purpose("Review loaded School relations").execute_for_list(&context).await?;
        assert_eq!(rows.data.len(), 1);
        let one = &rows.data[0];
        report("relations", json!({"school": E::school(one).get_name().eval().unwrap(),
            "type": E::school_type(E::school(one).get_school_type().eval().unwrap()).get_code().eval().unwrap(),
            "platform": E::platform(E::school(one).get_platform().eval().unwrap()).get_name().eval().unwrap()}));
        }
        // scenario: groups
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "groups") {
        let groups = Q::schools().group_by_school_type_as("type").count_as("count")
            .sum_student_capacity_as("total").avg_student_capacity_as("average").limit(10)
            .comment("Group School capacity by type").purpose("Verify provider aggregation").execute_for_rows(&context).await?;
        report("groups", json!(groups.data.iter().map(|r| json!({"type": number(r, "type"), "count": number(r, "count"),
            "total": number(r, "total"), "average": number(r, "average")})).collect::<Vec<_>>()));
        }
        // scenario: relation-metrics
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "relation-metrics") {
        let cards = Q::school_types_minimal().select_code().count_schools_as("_count")
            .sum_student_capacity_of_schools_as("_total", Q::schools()).order_by_code_asc().limit(10)
            .comment("Calculate SchoolType relation metrics").purpose("Verify provider relation aggregation").execute_for_list(&context).await?;
        report("relation-metrics", Json::Object(cards.data.iter().map(|r| (E::school_type(r).get_code().eval().unwrap(), json!({
            "count": r.dynamic_property("_count").and_then(|v| v.try_f64()).expect("Missing relation count"),
            "total": r.dynamic_property("_total").and_then(|v| v.try_f64()).expect("Missing relation total")
        }))).collect()));
        }
        // scenario: facets
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "facets") {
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
        }
        // scenario: page-boundaries
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "page-boundaries") {
            let mut pages = Vec::new(); let mut totals = Vec::new();
            for offset in [0, 2, 4, 6] {
                let page = Q::schools_minimal().select_name()
                    .order_by_student_capacity_desc().order_by_name_asc().order_by_id_asc().offset(offset, 2).count()
                    .comment("Traverse School pages including an empty tail").purpose("Verify stable page boundaries")
                    .execute_for_list(&context).await?;
                pages.push(names(&page)); totals.push(page.total_count.expect("Missing filtered total"));
            }
            report("page-boundaries", json!({"pages": pages, "totals": totals}));
        }
        // scenario: relation-predicates
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "relation-predicates") {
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
        }
        // scenario: blank-intent
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "blank-intent") {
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
        }
        // scenario: empty-page
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "empty-page") {
        let page = Q::schools_minimal().select_name().with_name_is("No such School")
            .order_by_student_capacity_desc().order_by_id_asc().offset(1, 2).count()
            .comment("Read a School filter with no matches").purpose("Verify empty page count").execute_for_list(&context).await?;
        report("empty-page", json!({"names": names(&page), "total": page.total_count.expect("Missing filtered total")}));
        }
        // scenario: filtered-groups
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "filtered-groups") {
        let groups = Q::schools().which_are_active().with_student_capacity_greater_than_or_equal_to(500).group_by_school_type_as("type").count_as("count")
            .sum_student_capacity_as("total").avg_student_capacity_as("average").limit(10)
            .comment("Aggregate active Schools with capacity at least 500").purpose("Verify provider aggregation").execute_for_rows(&context).await?;
        report("filtered-groups", json!(groups.data.iter().map(|r| json!({"type": number(r, "type"), "count": number(r, "count"),
            "total": number(r, "total"), "average": number(r, "average")})).collect::<Vec<_>>()));
        }
        // scenario: filtered-children
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "filtered-children") {
        let types = Q::school_types_minimal().select_code()
            .select_school_list_with(Q::schools_minimal().select_name().which_are_not_active().order_by_student_capacity_desc().order_by_id_asc().limit(2))
            .order_by_code_asc().limit(10).comment("Load inactive Schools for each type").purpose("Preserve parents with empty child lists")
            .execute_for_list(&context).await?;
        report("filtered-children", Json::Object(types.data.iter().map(|t| (E::school_type(t).get_code().eval().unwrap(), json!(
            (0..E::school_type(t).get_school_list().size().eval().unwrap()).map(|i|
                E::school_type(t).get_school_list().get(i).get_name().eval().unwrap()).collect::<Vec<_>>()
        ))).collect()));
        }
        // scenario: empty-facets
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "empty-facets") {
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
        }
        // scenario: top-n
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "top-n") {
        let types = Q::school_types_minimal().select_code()
            .select_school_list_with(Q::schools_minimal().select_name().order_by_student_capacity_desc().order_by_id_asc().limit(2))
            .order_by_code_asc().limit(10).comment("Load the two largest schools for each type").purpose("Verify Top-N across two parents")
            .execute_for_list(&context).await?;
        report("top-n", Json::Object(types.data.iter().map(|t| (E::school_type(t).get_code().eval().unwrap(), json!(
            (0..E::school_type(t).get_school_list().size().eval().unwrap()).map(|i|
                E::school_type(t).get_school_list().get(i).get_name().eval().unwrap()).collect::<Vec<_>>()
        ))).collect()));
        }
    }
    // scenario: update
    if phase == "update" {
        let mut school = load(&context, "Riverside Primary School").await?;
        let mut stale = load(&context, "Riverside Primary School").await?;
        let before = E::school(&school).get_version().eval().unwrap();
        school.update_student_capacity(950);
        let saved = school.audit_as("Approve School capacity revision").save(&context).await?;
        report("update", json!({"before": before, "after": E::school(&saved).get_version().eval().unwrap(), "capacity": E::school(&saved).get_student_capacity().eval().unwrap()}));
        stale.update_student_capacity(999);
        let result = stale.audit_as("Reject stale School capacity revision").save(&context).await;
        if let Err(error) = &result {
            let text = error.to_string().to_lowercase();
            assert!(["version", "optimistic", "conflict", "stale"].iter().any(|word| text.contains(word)), "{error}");
        }
        report("stale-write", json!({"rejected": result.is_err()}));
    }
    if phase == "read-update" {
        let school = load(&context, "Riverside Primary School").await?;
        report("read-update", json!({"capacity": E::school(&school).get_student_capacity().eval().unwrap(), "version": E::school(&school).get_version().eval().unwrap()}));
    }
    // scenario: delete
    if phase == "delete" {
        let mut school = load(&context, "Hill Secondary School").await?;
        school.mark_for_deletion();
        school.audit_as("Retire inactive School fixture").save(&context).await?;
    }
    if phase == "delete" || (phase == "read-delete" && std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "read-delete")) {
        let visible = Q::schools_minimal().with_name_is("Hill Secondary School").limit(2)
            .comment("Check the retired School is hidden").purpose("Verify soft deletion visibility").execute_for_list(&context).await?;
        if phase == "delete" { report(&phase, json!({"visible": visible.data.len()})); }
        else {
            let deleted = Q::schools_minimal().deleted_rows_only().with_name_is("Hill Secondary School").limit(2)
                .comment("Read the School tombstone").purpose("Verify persisted deletion intent").execute_for_list(&context).await?;
            report(&phase, json!({"visible": visible.data.len(), "deleted": deleted.data.len()}));
        }
    }
    if phase == "read-delete" {
        // scenario: deleted-groups
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "deleted-groups") {
        let groups = Q::schools().group_by_school_type_as("type").count_as("count")
            .sum_student_capacity_as("total").avg_student_capacity_as("average").limit(10)
            .comment("Aggregate surviving Schools after deletion").purpose("Verify provider aggregation").execute_for_rows(&context).await?;
        report("deleted-groups", json!(groups.data.iter().map(|r| json!({"type": number(r, "type"), "count": number(r, "count"),
            "total": number(r, "total"), "average": number(r, "average")})).collect::<Vec<_>>()));
        }
        // scenario: deleted-metrics
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "deleted-metrics") {
        let cards = Q::school_types_minimal().select_code().count_schools_as("_count")
            .sum_student_capacity_of_schools_as("_total", Q::schools()).order_by_code_asc().limit(10)
            .comment("Calculate relation metrics after School deletion").purpose("Verify provider relation aggregation").execute_for_list(&context).await?;
        report("deleted-metrics", Json::Object(cards.data.iter().map(|r| (E::school_type(r).get_code().eval().unwrap(), json!({
            "count": r.dynamic_property("_count").and_then(|v| v.try_f64()).expect("Missing relation count"),
            "total": r.dynamic_property("_total").and_then(|v| v.try_f64()).expect("Missing relation total")
        }))).collect()));
        }
        // scenario: deleted-facets
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "deleted-facets") {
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
        }
        // scenario: deleted-children
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "deleted-children") {
        let types = Q::school_types_minimal().select_code()
            .select_school_list_with(Q::schools_minimal().select_name().order_by_student_capacity_desc().order_by_id_asc().limit(2))
            .order_by_code_asc().limit(10).comment("Load surviving Schools for each type").purpose("Exclude tombstones from ordinary child lists")
            .execute_for_list(&context).await?;
        report("deleted-children", Json::Object(types.data.iter().map(|t| (E::school_type(t).get_code().eval().unwrap(), json!(
            (0..E::school_type(t).get_school_list().size().eval().unwrap()).map(|i|
                E::school_type(t).get_school_list().get(i).get_name().eval().unwrap()).collect::<Vec<_>>()
        ))).collect()));
        }
        // scenario: deleted-child-tombstones
        if std::env::var("SCHOOL_SCENARIO").map_or(true, |v| v == "deleted-child-tombstones") {
        let types = Q::school_types_minimal().select_code()
            .select_school_list_with(Q::schools_minimal().select_name().deleted_rows_only().order_by_student_capacity_desc().order_by_id_asc().limit(2))
            .order_by_code_asc().limit(10).comment("Load retired Schools for each live type").purpose("Keep child deletion scope separate from parent visibility")
            .execute_for_list(&context).await?;
        report("deleted-child-tombstones", Json::Object(types.data.iter().map(|t| (E::school_type(t).get_code().eval().unwrap(), json!(
            (0..E::school_type(t).get_school_list().size().eval().unwrap()).map(|i|
                E::school_type(t).get_school_list().get(i).get_name().eval().unwrap()).collect::<Vec<_>>()
        ))).collect()));
        }
    }
    println!("SCHOOL_OK phase={phase}");
    Ok(())
}
