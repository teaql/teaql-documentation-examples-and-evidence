import assert from "node:assert/strict";
import fs from "node:fs";
import { UserContext } from "teaql-ts";
import { SQLiteTeaQLClient } from "teaql-ts/sql/sqlite";
import { GENERATED_RUNTIME_MODULE } from "./runtime-module";
import { Q } from "./generated/Q";
import { E } from "./generated/E";

const report = (name: string, value: unknown) => console.log("SCHOOL_CASE " + JSON.stringify({case: name, value}));

async function main(): Promise<void> {
  const phase = process.argv[2];
  assert(["bootstrap", "transaction", "worker", "seed", "query", "update", "read-update", "delete", "read-delete"].includes(phase));
  assert(process.env.SCHOOL_DATABASE);
  const provider = new SQLiteTeaQLClient(process.env.SCHOOL_DATABASE, {});
  provider.install(GENERATED_RUNTIME_MODULE);
  const context = new UserContext().insertResource("dataService", provider);
  if (phase !== "worker") await context.ensureSchema();
  const load = async (name: string) => {
    const school = await Q.schools().withNameIs(name).limit(2)
      .comment("Load complete School state for mutation").purpose("Preserve optimistic version")
      .executeForOne(context);
    assert(school);
    return school;
  };
  if (phase === "seed") {
    const fixture = JSON.parse(fs.readFileSync(process.env.SCHOOL_FIXTURE!, "utf8"));
    for (const item of fixture.schools) {
      const school = Q.schools().comment("Create an advanced School fixture row")
        .purpose("Seed advanced School scenarios").newEntity(context);
      school.updatePlatform(1);
      if (item.type === "PRIMARY") school.updateSchoolTypeToPrimary();
      else school.updateSchoolTypeToSecondary();
      school.updateName(item.name);
      school.updateAddress(fixture.address);
      school.updateEstablishedDate(fixture.establishedDate);
      school.updateStudentCapacity(item.capacity);
      school.updateActive(item.active);
      await school.auditAs("Seed the advanced School fixture").save(context);
    }
  }

  // scenario: transaction-commit, transaction-rollback
  if (phase === "transaction") {
    const rollback = process.env.SCHOOL_SCENARIO === "transaction-rollback";
    const root = await Q.platforms().selectSchoolListWith(Q.schools().withNameIs("Riverside Primary School").limit(2))
      .limit(2).comment("Load the Platform and School transaction graph").purpose("Verify atomic graph writes").executeForOne(context);
    assert(root); const child = root.schoolList()[0]; assert(child);
    if (rollback) { const winner = await load("Riverside Primary School"); winner.updateStudentCapacity(801);
      await winner.auditAs("Advance School before the stale graph").save(context); }
    root.updateName("Transactional Campus"); child.updateStudentCapacity(810);
    console.log("SCHOOL_GRAPH_ATTEMPT");
    let rejected = false;
    try { await root.auditAs("Revise Platform and School atomically").save(context); }
    catch (error) { if (!rollback || !/version|optimistic|conflict|stale|authoritative persisted state/i.test(String(error))) throw error; rejected = true; }
    report(process.env.SCHOOL_SCENARIO!, {rejected});
  }
  // scenario: concurrent-same, concurrent-distinct
  if (phase === "worker") {
    const target = process.env.SCHOOL_TARGET!, worker = process.env.SCHOOL_WORKER!;
    const row = await load(target), observedVersion = Number(E.school(row).version().eval());
    const barrier = process.env.SCHOOL_BARRIER!;
    fs.writeFileSync(`${barrier}/${worker}.ready`, JSON.stringify({observedVersion}));
    const deadline = Date.now() + 30000;
    while (!fs.existsSync(`${barrier}/release`)) { assert(Date.now() < deadline, "Barrier timeout"); await new Promise(r => setTimeout(r, 10)); }
    row.updateStudentCapacity(worker === "a" ? 811 : 822);
    let outcome = "committed", conflictReason = "";
    try { await row.auditAs("Concurrent School capacity revision").save(context); }
    catch (error) { if (!/version|optimistic|conflict|stale|authoritative persisted state/i.test(String(error))) throw error; outcome = "conflict"; conflictReason = String(error); }
    console.log("SCHOOL_WORKER " + JSON.stringify({worker, target, observedVersion, outcome, conflictReason}));
  }

  if (phase === "query") {
    // scenario: continuous-ascending
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "continuous-ascending") {
      const pages: string[][] = [], plans: string[] = [], totals: number[] = [], observedCounts: number[] = [];
      for (const [offset, threshold] of [[0, 0], [2, 0], [4, 0]]) {
        const page = await Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(threshold)
          .orderByIdAscending().offset(offset).limit(2).optimizeForContinuousPageFetchWith("continuous-ascending", 60)
          .comment("Browse School pagination").purpose("Verify continuous-ascending").executeForList(context);
        pages.push(page.map(s => E.school(s).name().eval()!));
        plans.push(context.continuousPagePlan);

      }
      report("continuous-ascending", {pages, plans});
    }
    // scenario: continuous-descending
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "continuous-descending") {
      const pages: string[][] = [], plans: string[] = [], totals: number[] = [], observedCounts: number[] = [];
      for (const [offset, threshold] of [[0, 0], [2, 0], [4, 0]]) {
        const page = await Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(threshold)
          .orderByIdDescending().offset(offset).limit(2).optimizeForContinuousPageFetchWith("continuous-descending", 60)
          .comment("Browse School pagination").purpose("Verify continuous-descending").executeForList(context);
        pages.push(page.map(s => E.school(s).name().eval()!));
        plans.push(context.continuousPagePlan);

      }
      report("continuous-descending", {pages, plans});
    }
    // scenario: continuous-cache-miss
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "continuous-cache-miss") {
      const pages: string[][] = [], plans: string[] = [], totals: number[] = [], observedCounts: number[] = [];
      for (const [offset, threshold] of [[2, 0], [4, 0]]) {
        const page = await Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(threshold)
          .orderByIdAscending().offset(offset).limit(2).optimizeForContinuousPageFetchWith("continuous-cache-miss", 60)
          .comment("Browse School pagination").purpose("Verify continuous-cache-miss").executeForList(context);
        pages.push(page.map(s => E.school(s).name().eval()!));
        plans.push(context.continuousPagePlan);

      }
      report("continuous-cache-miss", {pages, plans});
    }
    // scenario: id-set-jump
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "id-set-jump") {
      const pages: string[][] = [], plans: string[] = [], totals: number[] = [], observedCounts: number[] = [];
      for (const [offset, threshold] of [[4, 0], [0, 0], [2, 0], [6, 0]]) {
        const page = await Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(threshold)
          .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(offset).limit(2).optimizePaginationWithIdSetConfig("id-set-jump", 60, 100).count()
          .comment("Browse School pagination").purpose("Verify id-set-jump").executeForList(context);
        pages.push(page.map(s => E.school(s).name().eval()!));
        plans.push(context.idSetPaginationPlan);
        totals.push(page.totalCount!); observedCounts.push(context.idSetPaginationCount!);
      }
      report("id-set-jump", {pages, plans, totals, observedCounts});
    }
    // scenario: id-set-empty
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "id-set-empty") {
      const pages: string[][] = [], plans: string[] = [], totals: number[] = [], observedCounts: number[] = [];
      for (const [offset, threshold] of [[0, 100000], [2, 100000]]) {
        const page = await Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(threshold)
          .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(offset).limit(2).optimizePaginationWithIdSetConfig("id-set-empty", 60, 100).count()
          .comment("Browse School pagination").purpose("Verify id-set-empty").executeForList(context);
        pages.push(page.map(s => E.school(s).name().eval()!));
        plans.push(context.idSetPaginationPlan);
        totals.push(page.totalCount!); observedCounts.push(context.idSetPaginationCount!);
      }
      report("id-set-empty", {pages, plans, totals, observedCounts});
    }
    // scenario: id-set-overflow
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "id-set-overflow") {
      const pages: string[][] = [], plans: string[] = [], totals: number[] = [], observedCounts: number[] = [];
      for (const [offset, threshold] of [[2, 0]]) {
        const page = await Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(threshold)
          .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(offset).limit(2).optimizePaginationWithIdSetConfig("id-set-overflow", 60, 3).count()
          .comment("Browse School pagination").purpose("Verify id-set-overflow").executeForList(context);
        pages.push(page.map(s => E.school(s).name().eval()!));
        plans.push(context.idSetPaginationPlan);
        totals.push(page.totalCount!); observedCounts.push(context.idSetPaginationCount!);
      }
      report("id-set-overflow", {pages, plans, totals, observedCounts});
    }
    // scenario: id-set-isolation
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "id-set-isolation") {
      const pages: string[][] = [], plans: string[] = [], totals: number[] = [], observedCounts: number[] = [];
      for (const [offset, threshold] of [[0, 500], [0, 1000], [0, 500]]) {
        const page = await Q.schoolsWithMinimalFields().selectName().withStudentCapacityGreaterThanOrEqualTo(threshold)
          .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(offset).limit(2).optimizePaginationWithIdSetConfig("id-set-isolation", 60, 100).count()
          .comment("Browse School pagination").purpose("Verify id-set-isolation").executeForList(context);
        pages.push(page.map(s => E.school(s).name().eval()!));
        plans.push(context.idSetPaginationPlan);
        totals.push(page.totalCount!); observedCounts.push(context.idSetPaginationCount!);
      }
      report("id-set-isolation", {pages, plans, totals, observedCounts});
    }
    // scenario: pagination
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "pagination") {
    const page = await Q.schoolsWithMinimalFields().selectName().whichAreActive()
      .withStudentCapacityGreaterThanOrEqualTo(500)
      .orderByStudentCapacityDescending().orderByIdAscending().offset(1).limit(2).count()
      .comment("Page active schools by capacity").purpose("Review the School directory")
      .executeForList(context);
    report("pagination", {names: page.map(s => E.school(s).name().eval()), total: page.totalCount});
    }
    // scenario: relations
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "relations") {
    const rows = await Q.schoolsWithMinimalFields().selectName().withNameIs("Riverside Primary School")
      .selectSchoolTypeWith(Q.schoolTypesWithMinimalFields().selectCode())
      .selectPlatformWith(Q.platformsWithMinimalFields().selectName()).limit(2)
      .comment("Load School type and platform").purpose("Review loaded School relations")
      .executeForList(context);
    assert.equal(rows.length, 1);
    report("relations", {school: E.school(rows[0]).name().eval(),
      type: E.schoolType(E.school(rows[0]).schoolType().eval()!).code().eval(),
      platform: E.platform(E.school(rows[0]).platform().eval()!).name().eval()});
    }
    // scenario: groups
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "groups") {
    const groups = await Q.schools().groupBySchoolType().countAs("count")
      .sumStudentCapacityAs("total").avgStudentCapacityAs("average").limit(10)
      .comment("Group School capacity by type").purpose("Verify provider aggregation")
      .executeForRows(context);
    report("groups", groups.map(r => ({type: Number(r.schoolType), count: Number(r.count), total: Number(r.total), average: Number(r.average)})));
    }
    // scenario: relation-metrics
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "relation-metrics") {
    const cards = await Q.schoolTypesWithMinimalFields().selectCode().countSchoolsAs("count")
      .sumStudentCapacityOfSchoolsAs("total", Q.schools()).orderByCodeAscending().limit(10)
      .comment("Calculate SchoolType relation metrics").purpose("Verify provider relation aggregation")
      .executeForRows(context);
    report("relation-metrics", Object.fromEntries(cards.map(r => [String(r.code), {count: Number(r.count), total: Number(r.total)}])));
    }
    // scenario: facets
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "facets") {
    const facets = (includeAll: boolean) => Q.schoolsWithMinimalFields().selectName().withNameIs("Riverside Primary School")
      .facetBySchoolTypeAs("types", Q.schoolTypesWithMinimalFields().selectCode().countSchoolsAs("count"), includeAll)
      .facetByPlatformAs("platforms", Q.platformsWithMinimalFields().selectName().countSchoolsAs("count"), false)
      .orderByIdAscending().limit(2)
      .comment("Facet the matching School set").purpose("Compare zero and matched buckets")
      .executeForList(context);
    const allRows = await facets(true), matched = await facets(false);
    report("facets", {includeAll: Object.fromEntries(allRows.facet("types")!.map(r => [String(r.code), Number(r.count)])),
      matchedOnly: Object.fromEntries(matched.facet("types")!.map(r => [String(r.code), Number(r.count)])),
      platforms: Object.fromEntries(allRows.facet("platforms")!.map(r => [String(r.name), Number(r.count)])),
      rows: allRows.map(s => E.school(s).name().eval())});
    }
        // scenario: page-boundaries
        if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "page-boundaries") {
            const pages: unknown[] = [], totals: unknown[] = [];
            for (const offset of [0, 2, 4, 6]) {
              const page = await Q.schoolsWithMinimalFields().selectName()
                .orderByStudentCapacityDescending().orderByNameAscending().orderByIdAscending().offset(offset).limit(2).count()
                .comment("Traverse School pages including an empty tail").purpose("Verify stable page boundaries")
                .executeForList(context);
              pages.push(page.map(s => E.school(s).name().eval())); totals.push(page.totalCount);
            }
            report("page-boundaries", {pages, totals});
        }
        // scenario: relation-predicates
        if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "relation-predicates") {
            const matching = await Q.schoolsWithMinimalFields().selectName()
              .withSchoolTypeMatching(Q.schoolTypesWithMinimalFields().withCodeIs("PRIMARY"))
              .orderByNameAscending().limit(10).comment("Match School type by child request")
              .purpose("Verify relation predicate semantics").executeForList(context);
            const excluding = await Q.schoolsWithMinimalFields().selectName()
              .withoutSchoolTypeMatching(Q.schoolTypesWithMinimalFields().withCodeIs("PRIMARY"))
              .orderByNameAscending().limit(10).comment("Exclude School type by child request")
              .purpose("Verify negative relation predicates").executeForList(context);
            const nested = await Q.schoolsWithMinimalFields().selectName()
              .withSchoolTypeMatching(Q.schoolTypesWithMinimalFields().withCodeIs("PRIMARY")
                .withPlatformMatching(Q.platformsWithMinimalFields().withNameIs("Campus Learning Platform")))
              .orderByNameAscending().limit(10).comment("Match School through type and platform")
              .purpose("Verify two-level relation predicates").executeForList(context);
            report("relation-predicates", {matching: matching.map(s => E.school(s).name().eval()),
              excluding: excluding.map(s => E.school(s).name().eval()), nested: nested.map(s => E.school(s).name().eval())});
        }
        // scenario: blank-intent
        if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "blank-intent") {
            const rejected: boolean[] = [];
            for (const [comment, purpose] of [[" ", "Verify blank comment rejection"], ["Check blank purpose rejection", " "]]) {
              let denied = false;
              try { await Q.schoolsWithMinimalFields().limit(1).comment(comment).purpose(purpose).executeForList(context); }
              catch (error) { assert(/comment|purpose|intent/i.test(String(error)), String(error)); denied = true; }
              rejected.push(denied);
            }
            report("blank-intent", {blankComment: rejected[0], blankPurpose: rejected[1]});
        }
    // scenario: empty-page
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "empty-page") {
    const page = await Q.schoolsWithMinimalFields().selectName().withNameIs("No such School")

      .orderByStudentCapacityDescending().orderByIdAscending().offset(1).limit(2).count()
      .comment("Read a School filter with no matches").purpose("Verify empty page count")
      .executeForList(context);
    report("empty-page", {names: page.map(s => E.school(s).name().eval()), total: page.totalCount});
    }
    // scenario: filtered-groups
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "filtered-groups") {
    const groups = await Q.schools().whichAreActive().withStudentCapacityGreaterThanOrEqualTo(500).groupBySchoolType().countAs("count")
      .sumStudentCapacityAs("total").avgStudentCapacityAs("average").limit(10)
      .comment("Aggregate active Schools with capacity at least 500").purpose("Verify provider aggregation")
      .executeForRows(context);
    report("filtered-groups", groups.map(r => ({type: Number(r.schoolType), count: Number(r.count), total: Number(r.total), average: Number(r.average)})));
    }
    // scenario: filtered-children
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "filtered-children") {
    const types = await Q.schoolTypesWithMinimalFields().selectCode()
      .selectSchoolListWith(Q.schoolsWithMinimalFields().selectName().whichAreNotActive()
        .orderByStudentCapacityDescending().orderByIdAscending().limit(2))
      .orderByCodeAscending().limit(10)
      .comment("Load inactive Schools for each type").purpose("Preserve parents with empty child lists")
      .executeForList(context);
    report("filtered-children", Object.fromEntries(types.map(t => [E.schoolType(t).code().eval(),
      Array.from({length: E.schoolType(t).schoolList().size().eval()!}, (_, i) => E.schoolType(t).schoolList().get(i).name().eval())])));
    }
    // scenario: empty-facets
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "empty-facets") {
    const facets = (includeAll: boolean) => Q.schoolsWithMinimalFields().selectName().withNameIs("No such School")
      .facetBySchoolTypeAs("types", Q.schoolTypesWithMinimalFields().selectCode().countSchoolsAs("count"), includeAll)
      .facetByPlatformAs("platforms", Q.platformsWithMinimalFields().selectName().countSchoolsAs("count"), false)
      .orderByIdAscending().limit(2)
      .comment("Facet the matching School set").purpose("Compare zero and matched buckets")
      .executeForList(context);
    const allRows = await facets(true), matched = await facets(false);
    report("empty-facets", {includeAll: Object.fromEntries(allRows.facet("types")!.map(r => [String(r.code), Number(r.count)])),
      matchedOnly: Object.fromEntries(matched.facet("types")!.map(r => [String(r.code), Number(r.count)])),
      platforms: Object.fromEntries(allRows.facet("platforms")!.map(r => [String(r.name), Number(r.count)])),
      rows: allRows.map(s => E.school(s).name().eval())});
    }
    // scenario: top-n
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "top-n") {
    const types = await Q.schoolTypesWithMinimalFields().selectCode()
      .selectSchoolListWith(Q.schoolsWithMinimalFields().selectName()
        .orderByStudentCapacityDescending().orderByIdAscending().limit(2))
      .orderByCodeAscending().limit(10)
      .comment("Load the two largest schools for each type").purpose("Verify Top-N across two parents")
      .executeForList(context);
    report("top-n", Object.fromEntries(types.map(t => [E.schoolType(t).code().eval(),
      Array.from({length: E.schoolType(t).schoolList().size().eval()!}, (_, i) => E.schoolType(t).schoolList().get(i).name().eval())])));
    }
  }
  // scenario: update
  if (phase === "update") {
    let school = await load("Riverside Primary School");
    const stale = await load("Riverside Primary School");
    const before = E.school(school).version().eval();
    school.updateStudentCapacity(950);
    school = await school.auditAs("Approve School capacity revision").save(context);
    report("update", {before, after: E.school(school).version().eval(), capacity: E.school(school).studentCapacity().eval()});
    stale.updateStudentCapacity(999);
    let rejected = false;
    try { await stale.auditAs("Reject stale School capacity revision").save(context); }
    catch (error) { assert(/version|optimistic|conflict|stale/i.test(String(error))); rejected = true; }
    report("stale-write", {rejected});
  }
  if (phase === "read-update") {
    const school = await load("Riverside Primary School");
    report("read-update", {capacity: E.school(school).studentCapacity().eval(), version: E.school(school).version().eval()});
  }
  // scenario: delete
  if (phase === "delete") {
    const school = await load("Hill Secondary School");
    school.markForDeletion();
    await school.auditAs("Retire inactive School fixture").save(context);
  }
  if (phase === "delete" || (phase === "read-delete" && (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "read-delete"))) {
    const visible = await Q.schoolsWithMinimalFields().withNameIs("Hill Secondary School").limit(2)
      .comment("Check the retired School is hidden").purpose("Verify soft deletion visibility")
      .executeForList(context);
    if (phase === "delete") report(phase, {visible: visible.length});
    else {
      const deleted = await Q.schoolsWithMinimalFields().deletedRowsOnly().withNameIs("Hill Secondary School").limit(2)
        .comment("Read the School tombstone").purpose("Verify persisted deletion intent")
        .executeForList(context);
      report(phase, {visible: visible.length, deleted: deleted.length});
    }
  }
  if (phase === "read-delete") {
    // scenario: deleted-groups
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "deleted-groups") {
    const groups = await Q.schools().groupBySchoolType().countAs("count")
      .sumStudentCapacityAs("total").avgStudentCapacityAs("average").limit(10)
      .comment("Aggregate surviving Schools after deletion").purpose("Verify provider aggregation")
      .executeForRows(context);
    report("deleted-groups", groups.map(r => ({type: Number(r.schoolType), count: Number(r.count), total: Number(r.total), average: Number(r.average)})));
    }
    // scenario: deleted-metrics
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "deleted-metrics") {
    const cards = await Q.schoolTypesWithMinimalFields().selectCode().countSchoolsAs("count")
      .sumStudentCapacityOfSchoolsAs("total", Q.schools()).orderByCodeAscending().limit(10)
      .comment("Calculate relation metrics after School deletion").purpose("Verify provider relation aggregation")
      .executeForRows(context);
    report("deleted-metrics", Object.fromEntries(cards.map(r => [String(r.code), {count: Number(r.count), total: Number(r.total)}])));
    }
    // scenario: deleted-facets
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "deleted-facets") {
    const facets = (includeAll: boolean) => Q.schoolsWithMinimalFields().selectName()
      .facetBySchoolTypeAs("types", Q.schoolTypesWithMinimalFields().selectCode().countSchoolsAs("count"), includeAll)
      .facetByPlatformAs("platforms", Q.platformsWithMinimalFields().selectName().countSchoolsAs("count"), false)
      .orderByStudentCapacityDescending().orderByIdAscending().limit(2)
      .comment("Facet the matching School set").purpose("Compare zero and matched buckets")
      .executeForList(context);
    const allRows = await facets(true), matched = await facets(false);
    report("deleted-facets", {includeAll: Object.fromEntries(allRows.facet("types")!.map(r => [String(r.code), Number(r.count)])),
      matchedOnly: Object.fromEntries(matched.facet("types")!.map(r => [String(r.code), Number(r.count)])),
      platforms: Object.fromEntries(allRows.facet("platforms")!.map(r => [String(r.name), Number(r.count)])),
      rows: allRows.map(s => E.school(s).name().eval())});
    }
    // scenario: deleted-children
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "deleted-children") {
    const types = await Q.schoolTypesWithMinimalFields().selectCode()
      .selectSchoolListWith(Q.schoolsWithMinimalFields().selectName()
        .orderByStudentCapacityDescending().orderByIdAscending().limit(2))
      .orderByCodeAscending().limit(10)
      .comment("Load surviving Schools for each type").purpose("Exclude tombstones from ordinary child lists")
      .executeForList(context);
    report("deleted-children", Object.fromEntries(types.map(t => [E.schoolType(t).code().eval(),
      Array.from({length: E.schoolType(t).schoolList().size().eval()!}, (_, i) => E.schoolType(t).schoolList().get(i).name().eval())])));
    }
    // scenario: deleted-child-tombstones
    if (!process.env.SCHOOL_SCENARIO || process.env.SCHOOL_SCENARIO === "deleted-child-tombstones") {
    const types = await Q.schoolTypesWithMinimalFields().selectCode()
      .selectSchoolListWith(Q.schoolsWithMinimalFields().selectName().deletedRowsOnly()
        .orderByStudentCapacityDescending().orderByIdAscending().limit(2))
      .orderByCodeAscending().limit(10)
      .comment("Load retired Schools for each live type").purpose("Keep child deletion scope separate from parent visibility")
      .executeForList(context);
    report("deleted-child-tombstones", Object.fromEntries(types.map(t => [E.schoolType(t).code().eval(),
      Array.from({length: E.schoolType(t).schoolList().size().eval()!}, (_, i) => E.schoolType(t).schoolList().get(i).name().eval())])));
    }
  }
  console.log(`SCHOOL_OK phase=${phase}`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
