import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const snapshotFile = path.resolve('src/data/conformance-snapshot.json');
const pageFile = path.resolve('docs/reference/conformance-status.md');
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const sourceFlag = args.indexOf('--source');
const refFlag = args.indexOf('--ref');
const sourceDir = path.resolve(
  sourceFlag >= 0 ? args[sourceFlag + 1] : '../teaql-conformance',
);
const sourceRef = refFlag >= 0 ? args[refFlag + 1] : 'HEAD';

function parseTable(markdown, heading) {
  const lines = markdown.split(/\r?\n/);
  const headingIndex = lines.findIndex((line) => line.trim() === heading);
  if (headingIndex < 0) {
    throw new Error(`Missing conformance section: ${heading}`);
  }

  const start = lines.findIndex(
    (line, index) => index > headingIndex && line.trim().startsWith('|'),
  );
  if (start < 0) {
    throw new Error(`Missing table below conformance section: ${heading}`);
  }

  const tableLines = [];
  for (let index = start; index < lines.length; index += 1) {
    if (!lines[index].trim().startsWith('|')) break;
    tableLines.push(lines[index].trim());
  }

  const cells = (line) =>
    line
      .slice(1, -1)
      .split('|')
      .map((cell) => cell.trim());
  const headers = cells(tableLines[0]);
  const rows = tableLines.slice(2).map(cells);
  if (rows.some((row) => row.length !== headers.length)) {
    throw new Error(`Malformed table below conformance section: ${heading}`);
  }
  return {headers, rows};
}

function readCommittedSnapshot() {
  const commit = execFileSync('git', ['-C', sourceDir, 'rev-parse', sourceRef], {
    encoding: 'utf8',
  }).trim();
  const readme = execFileSync('git', ['-C', sourceDir, 'show', `${commit}:README.md`], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  const runtimeCore = execFileSync(
    'git',
    ['-C', sourceDir, 'show', `${commit}:design/runtime-core-capability-matrix.md`],
    {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024},
  );
  const capturedOn = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  return {
    schemaVersion: 1,
    source: {
      repository: 'teaql-conformance',
      visibility: 'private',
      commit,
      ref: sourceRef,
      capturedOn,
      scope: sourceRef === 'HEAD' ? 'committed-head' : 'committed-ref',
      documents: ['README.md', 'design/runtime-core-capability-matrix.md'],
    },
    tables: {
      statusVocabulary: parseTable(readme, '## How to read the matrices'),
      runtimeEvidenceVocabulary: parseTable(runtimeCore, '## Status vocabulary'),
      languageMarketTiers: parseTable(readme, '## Language market tiers'),
      queryCapabilities: parseTable(readme, '### Query capability transition matrix'),
      runtimeCore: parseTable(readme, '### Runtime core capability matrix'),
      generatedWorkspaces: parseTable(readme, '### Generated workspace support matrix'),
      tfpRoles: parseTable(readme, '### TeaQL Federal Protocol language matrix'),
    },
  };
}

function renderTable(table) {
  const header = `| ${table.headers.join(' | ')} |`;
  const separator = `| ${table.headers.map(() => '---').join(' | ')} |`;
  const rows = table.rows.map((row) => `| ${row.join(' | ')} |`);
  return [header, separator, ...rows].join('\n');
}

function renderPage(snapshot) {
  const shortCommit = snapshot.source.commit.slice(0, 12);
  const refArgument =
    snapshot.source.ref && snapshot.source.ref !== 'HEAD'
      ? ` --ref ${snapshot.source.ref}`
      : '';
  return `---
title: Cross-language Conformance Status
description: Public snapshot of TeaQL's seven-runtime semantic, workspace, and TFP alignment.
verification_status: version-sensitive
verified_version: conformance-${shortCommit}
authority: teaql-conformance-committed-snapshot
owner: runtime-and-documentation-maintainers
update_trigger: committed-conformance-matrix-change
---

# Cross-language Conformance Status

This page summarizes an internal TeaQL Conformance snapshot at revision
\`${shortCommit}\`. The source repository is private; its raw tests and dashboard
are not publicly accessible. The tables below are a published maintainer summary,
not a link to independently downloadable test evidence. The snapshot was captured on
**${snapshot.source.capturedOn}** from committed repository ref
\`${snapshot.source.ref ?? 'HEAD'}\`; uncommitted design drafts are deliberately
excluded.

This is a capability and evidence snapshot, not a package-version table or a
support-lifetime promise. Use [Latest Versions](/docs/reference/latest-versions/) for current
generator and package coordinates, and [Support Lifecycle](/docs/reference/support-lifecycle/)
for the distinction between tested and supported combinations.

## How to read the status marks

${renderTable(snapshot.tables.statusVocabulary)}

Runtime execution rows use a second, deliberately separate vocabulary:

${renderTable(snapshot.tables.runtimeEvidenceVocabulary)}

Design marks such as \`●\` and execution results such as \`PASS\` or \`✅\`
answer different questions. A market tier also does not turn an unverified
capability into a verified one.

## Language market tiers

${renderTable(snapshot.tables.languageMarketTiers)}

Tier 1 identifies the languages used most often in campaigns, examples, and
routine release verification. Tier 2 runtimes remain supported cross-language
targets; the tier does not weaken the shared semantic contract.

## Runtime core capabilities

${renderTable(snapshot.tables.runtimeCore)}

These rows summarize retained executable behavior for the shared runtime
lifecycle. Provider-specific depth and released-package verification remain
separate evidence dimensions.

## Query capability alignment

${renderTable(snapshot.tables.queryCapabilities)}

The language columns describe the generated native API families. The TFP
column describes the portable wire subset and may intentionally lag native
runtime APIs.

## Generated workspace targets

${renderTable(snapshot.tables.generatedWorkspaces)}

A listed target is selectable generator output. It becomes verified only after
its generated workspace passes the relevant build and runtime gates.

## TeaQL Federal Protocol roles

${renderTable(snapshot.tables.tfpRoles)}

Client and server roles are intentionally separate. Cross-language execution
evidence is narrower than the existence of a client or endpoint implementation.

## Refresh procedure

For maintainers with authorized access to a local conformance checkout, run
from the site repository:

\`\`\`bash
npm run sync:conformance -- --source ../teaql-conformance${refArgument}
npm run check:conformance-snapshot
\`\`\`

The sync command defaults to \`git show HEAD:README.md\`. When a checkout has
local work, maintainers may pass an already fetched committed ref such as
\`--ref origin/main\`; working-tree drafts are never read. Review the source
commit and generated diff before publishing.
`;
}

function validateSnapshot(snapshot) {
  if (snapshot.schemaVersion !== 1) throw new Error('Unsupported snapshot schema version.');
  if (!/^[0-9a-f]{40}$/.test(snapshot.source?.commit ?? '')) {
    throw new Error('Snapshot must record a full committed Git SHA.');
  }
  const requiredTables = [
    'statusVocabulary',
    'runtimeEvidenceVocabulary',
    'languageMarketTiers',
    'queryCapabilities',
    'runtimeCore',
    'generatedWorkspaces',
    'tfpRoles',
  ];
  for (const name of requiredTables) {
    const table = snapshot.tables?.[name];
    if (!table?.headers?.length || !table?.rows?.length) {
      throw new Error(`Snapshot table is empty: ${name}`);
    }
  }
}

if (checkOnly) {
  const snapshot = JSON.parse(fs.readFileSync(snapshotFile, 'utf8'));
  validateSnapshot(snapshot);
  const expectedPage = renderPage(snapshot);
  const actualPage = fs.readFileSync(pageFile, 'utf8');
  if (actualPage !== expectedPage) {
    console.error('Conformance status page is stale. Run npm run sync:conformance.');
    process.exit(1);
  }
  console.log(
    `Conformance snapshot confirmed: ${snapshot.source.commit.slice(0, 12)} (${snapshot.source.capturedOn})`,
  );
  process.exit(0);
}

if (!fs.existsSync(path.join(sourceDir, '.git'))) {
  throw new Error(`Conformance checkout not found: ${sourceDir}`);
}
const snapshot = readCommittedSnapshot();
validateSnapshot(snapshot);
fs.writeFileSync(snapshotFile, `${JSON.stringify(snapshot, null, 2)}\n`);
fs.writeFileSync(pageFile, renderPage(snapshot));
console.log(
  `Synced committed conformance ${snapshot.source.commit.slice(0, 12)} into ${path.relative('.', snapshotFile)} and ${path.relative('.', pageFile)}`,
);
