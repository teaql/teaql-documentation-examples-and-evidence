import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const receiptPath = '/examples/school/advanced/verification-transactions-2026-10-27.json';
const receipt = JSON.parse(fs.readFileSync(path.join(root, 'static', receiptPath)));
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'static/examples/school/advanced/scenario-catalog.json')));
const languages = [
  ['java', 'Java', 'java', 'SchoolCheck.java', 'Grouped queries use `aggregation(context).toList()`. Relation metrics use typed lists and `getDynamicProperty(alias)`. Catch the public `ConcurrentModifyException` for stale writes.'],
  ['rust', 'Rust', 'rust', 'main.rs', 'Grouped queries use `execute_for_rows`. Relation metrics use `execute_for_list` and underscore-prefixed aliases (`_count`, `_total`) through the public `Entity::dynamic_property` accessor. For multi-entity writes use the native typed transaction scope and its `save_audited` method for both entities. Saving a parent does not flush a changed child clone. The cursor miss observation fix is **WORKSPACE PASS — RELEASE PENDING**.'],
  ['typescript', 'TypeScript', 'typescript', 'main.ts', 'Analytic rows use `executeForRows`. The native group key is `schoolType`; do not assume a group alias changes it in this generator/runtime pair. Deleted-row readback passes with the explicitly selected workspace fix; published 0.3.1 remains covered by the earlier failure receipt. **WORKSPACE PASS — RELEASE PENDING**.'],
  ['python', 'Python', 'python', 'main.py', 'Analytic rows are dictionaries from `execute_for_rows`; the native group key is `school_type`. Version 0.3.1 reports a rejected stale update as missing authoritative persisted state; the example also checks that capacity remains 950 in SQLite. Continuous cursor execution and counted fallback observations require the recorded workspace repair: **WORKSPACE PASS — RELEASE PENDING**.'],
  ['go', 'Go', 'go', 'main.go', 'Analytic records use `ExecuteRecords` and public `Value` conversion methods. Use scoped Assist for `SelectSchoolTypeWith` and `SelectPlatformWith`. The recorded Go workspace also deep-clones filtered child requests so one parent cannot contaminate the next probe. Apply both the recorded relation-isolation and ID-set observation patches before running. This result remains **WORKSPACE PASS — RELEASE PENDING**.'],
  ['dotnet', 'C# / .NET', 'csharp', 'Program.cs', 'Analytic `Record` fields are TeaQL `Value` objects. Read numbers with `TryF64()` and text with `TryText()`; do not cast the wrapper through `Convert`. The native group key is `school_type`. A stale write in 0.3.1 reports missing authoritative persisted state, followed by an independent database check. The workspace repair separates continuous cursor execution from ID sets and retains fallback observations: **WORKSPACE PASS — RELEASE PENDING**.'],
  ['swift', 'Swift', 'swift', 'main.swift', 'Use `executeForRows` for analytic `TeaQLRecord` values and `executeForList` for typed `SmartList` values. Facet options require the Swift label `includeAllFacets:`. Load a bounded list and require exactly one School before mutation.'],
];
const cases = catalog.cases.filter(c => c.excerpt).map(c => [c.id, c.title, c.description]);

// Extract actual read-case bodies, excluding the runner's scenario-selection guard.
function excerpt(source, name, language) {
  const marker = new RegExp(`^([ \\t]*)(?://|#) scenario: (?:[^\\n]*, )?${name}(?:, [^\\n]*)?$`, 'm');
  const match = marker.exec(source);
  if (!match) throw new Error(`Missing ${language}/${name} source marker`);
  const tail = source.slice(match.index + match[0].length + 1);
  let lines = tail.split('\n');
  if (!lines[0].trim().startsWith('if ')) throw new Error(`Missing scenario guard ${language}/${name}`);
  lines.shift();
  if (language === 'python') {
    const end = lines.findIndex(l => l.trim() && l.length - l.trimStart().length <= match[1].length);
    if (end >= 0) lines = lines.slice(0, end);
  } else {
    // Count balanced code delimiters; nested loops can share the guard's indent.
    let depth = 1;
    const end = lines.findIndex(line => {
      const code = line.replace(/"(?:\\.|[^"\\])*"/g, '""');
      depth += (code.match(/\{/g) || []).length - (code.match(/\}/g) || []).length;
      return depth === 0;
    });
    if (end < 0) throw new Error(`Missing guard end ${language}/${name}`);
    lines = lines.slice(0, end);
  }
  const indent = Math.min(...lines.filter(l => l.trim()).map(l => l.length - l.trimStart().length));
  return lines.map(l => l.slice(indent).trimEnd()).join('\n').trimEnd();
}

let stale = false;
for (const [key, name, fence, file, note] of languages) {
  const sourceUrl = `/examples/school/advanced/${key}/${file}`;
  const source = fs.readFileSync(path.join(root, 'static', sourceUrl), 'utf8');
  const result = receipt.runtimes[key];
  const workspace = result.verification.qualification === 'workspace-pending-release';
  const status = result.verification.status === 'PASS'
    ? `**${receipt.recordedOn}: ${result.passed}/${result.total} scenario assertions and all eight baseline SQLite checkpoints plus four isolated mutation databases PASS${workspace ? ' on the qualified workspace runtime — RELEASE PENDING' : ' on the published runtime'}.**`
    : `**${receipt.recordedOn}: ${result.passed}/${result.total} scenario assertions PASS; full suite FAIL.** See the [recorded result](/docs/core/getting-started/school-advanced-scenarios#remaining-release-gap).`;
  const common = `[Shared School model](/examples/school/model.xml), [five-school fixture](/examples/school/advanced/fixture.json), [expected results](/examples/school/advanced/expectations.json), [coverage priorities](/docs/core/getting-started/school-advanced-scenarios#coverage-priorities), and [dated receipt](${receiptPath}).`;
  const pendingFlag = {rust: ' --rust-runtime ../teaql-rs-pagination', python: ' --python-runtime ../teaql-python-pagination', dotnet: ' --dotnet-runtime ../teaql-dotnet-pagination'}[key] || '';
  const command = `node scripts/school-examples.mjs --suite advanced --language ${key}${key === 'go' ? ' --go-runtime ../teaql-golang' : key === 'typescript' ? ' --typescript-runtime ../teaql-ts' : pendingFlag}`;
  const advanced = `---
title: ${name} Advanced Data Operations
description: Executable School multi-entity rollback, synchronized concurrent writes, continuous and retained-ID pagination, paging boundaries, nested predicates, empty results, filtered children, analytics and deletion checks for ${name}.
---

# ${name} Advanced Data Operations

${status}

${common}

The excerpts below are synchronized from the [complete executable application](${sourceUrl}).
Its imports, composition root and result-reporting helpers are in that file.
Follow the [shared setup and evidence contract](/docs/core/getting-started/school-advanced-scenarios)
before adapting these calls. Request current entity/action Assist, then scoped field
Assist; keep generated domain libraries unchanged.

${note}

Run from the site checkout with the native prerequisites in the
[seven-runtime baseline](/docs/core/getting-started/school-seven-runtimes):

\`\`\`bash
${command}
\`\`\`

${cases.map(([id, title, description]) => `## ${title} {#${id}}\n\n${description}\n\n\`\`\`${fence}\n${excerpt(source, id, key)}\n\`\`\``).join('\n\n')}

## Atomic Platform and School commit {#transaction-commit}

The commit control changes Platform to \`Transactional Campus\` and Riverside to capacity 810;
both versions become 2. The runner clones the seeded database for each case.
Rust uses one typed transaction capability for both audited saves; other runtimes
save the loaded Platform graph and its School child.

\`\`\`${fence}
${excerpt(source, 'transaction-commit', key)}
\`\`\`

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

\`\`\`${fence}
${excerpt(source, 'concurrent-same', key)}
\`\`\`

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
`;
  const scenarios = `---
slug: /languages/${key}-scenarios
title: ${name} School Scenarios
description: Run the shared School acceptance scenarios with the ${name} runtime.
---

# ${name} School Scenarios

Start with the [${name} Order tutorial](/docs/languages/${key}-order-tutorial) for an ordered read/edit/page walkthrough,
the [Order API usage guide](/docs/reference/order-api-usage) for native return shapes, and
[${name} Order troubleshooting](/docs/languages/${key}/debugging#order-troubleshooting) for failure recovery.
Continue with [${name} advanced Order mutations](/docs/languages/${key}-order-mutations)
for explicit deletion, status transitions and stale-version recovery.
For export, retained-ID jumps and provider totals, follow the
[${name} Order query tutorials](/docs/languages/${key}-order-queries).
For model upgrades, trusted sessions and authorization boundaries, use
[${name} Order Isolation](/docs/languages/${key}-order-isolation).
The [coverage matrix](/docs/reference/seven-language-doc-coverage) tracks remaining writing gaps.

For the new Order teaching path, see [Order Workflows Across Seven Runtimes](/docs/core/getting-started/order-workflow).
Its seventeen native Order scenarios now pass across all seven languages (119/119, SQLite 7/7).
Retained ID-set pagination and filtered order summaries join bounded search, continuous export and all P1 cases: explicit line removal,
status transitions, expired versions and two-process writes to the same or different orders.
Use the [${name} Order P2 executable](/examples/order/p2-insights/native/${key}/${key === 'java' ? 'OrderCheck.java' : file})
and [P2 retained-ID and summary receipt](/examples/order/p2-insights/evidence/native-sqlite-2026-10-27.json).
Each language has 106 independent database checkpoints, including unchanged rows after every page and summary sequence.
That core stage used only local evidence: the unchanged model, retained evaluation and locally rendered Assist; no fresh online evaluation was claimed.
The complete Order suite keeps Go, TypeScript, Rust, Python and .NET pending release;
nullable generation and pagination Assist repairs remain pending generator deployment.
The evaluated isolation model revision adds buyer/tenant enforcement (7/7) with 350 new SQLite checkpoints.
Use the [${name} isolation executable](/examples/order/p2-isolation/native/${key}/${key === 'java' ? 'OrderCheck.java' : file})
and [isolation receipt](/examples/order/p2-isolation/evidence/native-sqlite-2026-10-27.json) for scoped reads, counts, caches and audited writes.
Its generator intent/session and Assist repairs remain pending deployment.
The evaluated stock model revision 1.2.0 adds atomic reservation, late-insert rollback and scoped idempotency (7/7).
Its 392 SQLite checkpoints include 42 synchronized oversell/duplicate race rounds across seven runtimes.
Use the [${name} stock executable](/examples/order/p2-stock/native/${key}/${key === 'java' ? 'OrderCheck.java' : file})
and [stock receipt](/examples/order/p2-stock/evidence/native-sqlite-2026-10-28.json).
Java and Rust use one native explicit transaction; the other five use an audited aggregate save.
The tenant version gate serializes participating reservation writers; multi-SKU fulfillment and sustained throughput are outside this fixture.
The stock stage also uses local evidence only, with existing runtime and new generator deployment qualifications retained.
The lifecycle stage adds request cancellation, provider statement and real COMMIT faults (7/7),
with 315 SQLite checkpoints, 147 lock probes and recovery using the same provider.
Use the [${name} lifecycle executable](/examples/order/p2-faults/native/${key}/${key === 'java' ? 'OrderCheck.java' : file})
and [lifecycle receipt](/examples/order/p2-faults/evidence/native-sqlite-2026-10-28.json).
Java 1.555-RELEASE fails COMMIT cleanup in this new scope; its JDBC workspace repair is **RELEASE PENDING**.
Earlier Java published passes remain attached to their narrower core/isolation/stock and School scopes.
Cancellation is cooperative at an awaited checkpoint; external event delivery remains outside this evidence.
A separate sustained-load stage now passes 7/7, using four retained native workers per language for 120 seconds.
Its 13,951 requests include rollback, native resource gauges, drain, cooldown, same-provider recovery and close;
77 read-only SQLite snapshots and 49 writer probes remain distinct from business request counts.
Use the [${name} sustained-load executable](/examples/order/p2-stress/native/${key}/${key === 'java' ? 'OrderCheck.java' : file}),
[resource verification scope](/docs/core/getting-started/order-workflow#sustained-concurrency) and
[sustained-load receipt](/examples/order/p2-stress/evidence/native-sqlite-2026-10-28.json).
Java, Go, TypeScript, Rust, Python and .NET retain the lifecycle workspace pending-release markers;
Swift uses the same published 0.3.1. This finite SQLite soak does not establish maximum throughput or absence of all heap leaks.
School qualifications and the earlier Order receipts remain unchanged.
This page retains the executable School regression baseline below.

Every runtime now uses the same School model and five-school dataset for these
advanced scenarios. ${status}

${common}

| Scenario | Same acceptance result in every language |
| --- | --- |
${[...cases, ...catalog.cases.filter(c => c.stage === 'transactions').map(c => [c.id, c.title, c.description])].map(([id, title, description]) => `| [${title}](/docs/languages/${key}/advanced/data-operations#${id}) | ${description} |`).join('\n')}
| [Update and stale version](/docs/languages/${key}/advanced/data-operations#update) | Save capacity 950 at version 2; reject the old copy at 999; read the saved state after restart. |
| [Soft deletion](/docs/languages/${key}/advanced/data-operations#delete) | Hide Hill from normal reads, retain version -2, and read one tombstone after restart. |

## Execute the scenarios

Use the [shared runner instructions](/docs/core/getting-started/school-advanced-scenarios#run-it)
and native prerequisites from the [basic School check](/docs/core/getting-started/school-seven-runtimes).

\`\`\`bash
${command}
\`\`\`

The [complete ${name} application](${sourceUrl}) contains all phases, native imports,
query intent and audited saves. The [advanced guide](/docs/languages/${key}/advanced/data-operations)
shows source-synchronized excerpts and expected values. Both query failures and
database failures return a nonzero runner exit code.

## Language-specific result handling

${note}

The [cross-language query contract](/docs/core/core-concepts/query-contract) describes
the broader capability catalog. The [common data-operations guide](/docs/core/core-concepts/data-operations)
explains typed lists, analytic records and Facet sidecars. Capabilities outside
this executable fixture need their own provider-specific evidence.
`;
  for (const [relative, contents] of [[`docs/languages/${key}/scenarios.md`, scenarios], [`docs/languages/${key}/advanced/data-operations.md`, advanced]]) {
    const target = path.join(root, relative);
    if (process.argv.includes('--check')) {
      if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== contents) {
        console.error(`School documentation is stale: ${relative}`); stale = true;
      }
    } else fs.writeFileSync(target, contents);
  }
}
if (stale) process.exitCode = 1;
else console.log('Seven-language School scenario documentation is synchronized.');
