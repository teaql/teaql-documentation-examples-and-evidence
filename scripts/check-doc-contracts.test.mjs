import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import test from 'node:test';

const checker = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  'check-doc-contracts.mjs',
);

test('requires all seven executable School fixtures', () => {
  const result = runChecker('The School fixture must cover all seven runtimes.', {
    sources: {'static/examples/school/go/main.go': null},
  });
  assert.equal(result.status, 1);
  assert.match(result.output, /school-runtime-coverage.*Missing executable go/);
});

test('checks query and audit contracts in executable School source', () => {
  const result = runChecker('The School fixture must preserve audit context.', {
    sources: {'static/examples/school/python/main.py': 'await school.save(context)\n'},
  });
  assert.equal(result.status, 1);
  assert.match(result.output, /school\/python\/main.py.*mutation-audit/);
});

test('checks every advanced runtime and analytic terminal', () => {
  const missing = runChecker('Advanced sources cover every runtime.', {
    sources: {'static/examples/school/advanced/swift/main.swift': null},
  });
  assert.equal(missing.status, 1);
  assert.match(missing.output, /school-runtime-coverage.*Missing executable swift/);
  for (const [file, code] of [
    ['java/SchoolCheck.java', 'Q.schools().aggregation(context);'],
    ['go/main.go', 'lib.Q.Schools().ExecuteRecords(context)'],
  ]) {
    const result = runChecker('Analytics require the same query intent.', {
      sources: {['static/examples/school/advanced/' + file]: code},
    });
    assert.equal(result.status, 1);
    assert.match(result.output, /query-intent/);
  }
});

function frontMatter() {
  return `---
title: Contract Fixture
description: A deliberately long fixture used to exercise TeaQL documentation contracts.
---

# Contract Fixture

This fixture contains enough maintained prose to pass the thin-page guard. It
describes a small documentation scenario without claiming product support,
authorization, compliance, provider compatibility, or runtime behavior outside
the exact text supplied by each test. The remaining words keep the reader
outcome realistic and make the fixture representative of an ordinary guide.
`;
}

function runChecker(body, {agentRules, sources = {}} = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'teaql-doc-contract-'));
  const docs = path.join(directory, 'docs');
  fs.mkdirSync(docs, {recursive: true});
  fs.cpSync(path.resolve(path.dirname(checker), '../static/examples/school'),
    path.join(directory, 'static/examples/school'), {recursive: true});
  fs.writeFileSync(path.join(docs, 'guide.md'), `${frontMatter()}\n${body}\n`);
  fs.writeFileSync(
    path.join(directory, 'sidebars.js'),
    "module.exports = {docsSidebar: ['guide']};\n",
  );
  for (const [name, content] of Object.entries(sources)) {
    const target = path.join(directory, name);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    if (content === null) fs.rmSync(target);
    else fs.writeFileSync(target, content);
  }

  if (agentRules !== undefined) {
    const agentDirectory = path.join(docs, 'agent');
    fs.mkdirSync(agentDirectory, {recursive: true});
    fs.writeFileSync(path.join(agentDirectory, 'agent-rules-and-prompts.md'), agentRules);
    fs.writeFileSync(
      path.join(directory, 'sidebars.js'),
      "module.exports = {docsSidebar: ['guide', 'agent/agent-rules-and-prompts']};\n",
    );
  }

  const result = spawnSync(process.execPath, [checker], {
    cwd: directory,
    encoding: 'utf8',
  });
  fs.rmSync(directory, {recursive: true, force: true});
  return {
    status: result.status,
    output: `${result.stdout}${result.stderr}`,
  };
}

test('accepts a query with both intent fields and an audited mutation', () => {
  const result = runChecker(`
\`\`\`rust
let records = Q::records()
    .comment("Query records")
    .purpose("Build the authorized list")
    .execute_for_list(&ctx)
    .await?;

record.audit_as("Update authorized record").save(&ctx).await?;
\`\`\`
`);
  assert.equal(result.status, 0, result.output);
});

test('accepts either intent order and intervening query methods', () => {
  const result = runChecker(`
\`\`\`rust
let records = Q::records()
    .purpose("Build the authorized list")
    .filter_by_status("OPEN")
    .comment("Query records")
    .top(20)
    .execute_for_list(&ctx)
    .await?;
\`\`\`
`);
  assert.equal(result.status, 0, result.output);
});

test('rejects a query missing either intent field', () => {
  const result = runChecker(`
\`\`\`rust
let records = Q::records()
    .comment("Query records")
    .execute_for_list(&ctx)
    .await?;
\`\`\`
`);
  assert.equal(result.status, 1);
  assert.match(result.output, /query-intent/);
});

test('rejects current SQLx provider labeling but allows historical removal text', () => {
  const invalid = runChecker('Choose the SQLx PostgreSQL provider for the current runtime.');
  assert.equal(invalid.status, 1);
  assert.match(invalid.output, /unsupported-current-claim/);

  const historical = runChecker(
    'Historical SQLx PostgreSQL provider guidance was removed during the current provider migration.',
  );
  assert.equal(historical.status, 0, historical.output);
});

test('rejects legacy formatter variables in generated-workspace shell examples', () => {
  const result = runChecker(`
\`\`\`bash
TEAQL_SQL_LOG=_full cargo run
\`\`\`
`);
  assert.equal(result.status, 1);
  assert.match(result.output, /legacy-generated-workspace-config/);
});

test('rejects a non-mutating dry-run promise but allows the current warning', () => {
  const invalid = runChecker(
    'Set `_dryrun`; it is non-mutating and only outputs migration SQL without executing changes.',
  );
  assert.equal(invalid.status, 1);
  assert.match(invalid.output, /unsupported-current-claim/);

  const warning = runChecker(
    'Do not assume `_dryrun` is non-mutating until the generated runtime is fixed and verified.',
  );
  assert.equal(warning.status, 0, warning.output);
});

test('rejects descriptor-only Ensure Schema guidance', () => {
  const invalid = runChecker(
    'At startup call `ensureSchema(GeneratedRuntimeModule.module.entities)` to create the schema.',
  );
  assert.equal(invalid.status, 1);
  assert.match(invalid.output, /unsupported-current-claim/);

  const warning = runChecker(
    'Do not call `ensureSchema(module.entities)` because it bypasses module-owned bootstrap behavior.',
  );
  assert.equal(warning.status, 0, warning.output);
});

test('requires the maintained Agent Rules intent statements', () => {
  const missing = runChecker('No agent guidance is defined here.', {
    agentRules: `${frontMatter()}\nAgents should add intent before queries.`,
  });
  assert.equal(missing.status, 1);
  assert.match(missing.output, /agent-query-intent/);

  const valid = runChecker('The guide remains valid.', {
    agentRules: `${frontMatter()}
Every query provides both comment and purpose before execution.
They may appear in either order and need not be adjacent.`,
  });
  assert.equal(valid.status, 0, valid.output);
});

const runtimeCases = [
  ['java', 'comment', 'purpose', 'executeForList', 'auditAs', 'save'],
  ['rust', 'comment', 'purpose', 'execute_for_list', 'audit_as', 'save'],
  ['typescript', 'comment', 'purpose', 'executeForList', 'auditAs', 'save'],
  ['python', 'comment', 'purpose', 'execute_for_list', 'audit_as', 'save'],
  ['go', 'Comment', 'Purpose', 'ExecuteForList', 'AuditAs', 'Save'],
  ['csharp', 'Comment', 'Purpose', 'ExecuteForListAsync', 'AuditAs', 'SaveAsync'],
  ['swift', 'comment', 'purpose', 'executeForList', 'auditAs', 'save'],
];
const fence = (language, code) => `\`\`\`${language}\n${code}\n\`\`\``;

for (const [language, comment, purpose, execute, audit, save] of runtimeCases) {
  test(`${language}: accepts both intent orders, nesting and audited saves`, () => {
    const code = `Q.records().${purpose}("Review records").
      select(Q.children().limit(3)).${comment}("Load records").${execute}(context);
    Q.records().${comment}("Load other records").${purpose}("Review other records").${execute}(context);
    record.${audit}("Approve update").${save}(context);`;
    const result = runChecker(fence(language, code));
    assert.equal(result.status, 0, result.output);
  });

  test(`${language}: rejects missing or blank intent and unaudited mutations`, () => {
    for (const code of [
      `Q.records().${comment}("Load records").${execute}(context);`,
      `Q.records().${purpose}("Review records").${execute}(context);`,
      `Q.records().${comment}(" ").${purpose}("Review records").${execute}(context);`,
      `Q.records().${comment}("Load records").${purpose}("\\t\\n").${execute}(context);`,
      `record.${save}(context);`,
      `record.${audit}(" ").${save}(context);`,
    ]) {
      const result = runChecker(fence(language, code));
      assert.equal(result.status, 1, code);
      assert.match(result.output, /query-intent|mutation-audit/);
    }
  });
}

test('checks documented language aliases and Go line-break chaining', () => {
  for (const language of ['ts', 'js', 'javascript', 'py', 'golang', 'cs', 'c#', 'dotnet']) {
    const invalid = runChecker(fence(language, 'Q.records().\nExecuteForRowsAsync(context);'));
    assert.equal(invalid.status, 1, language);
    assert.match(invalid.output, /query-intent/);
  }
});

test('does not borrow intent or audit from another statement or nested request', () => {
  const invalid = [
    'Q.other().comment("Read").purpose("Review"); Q.records().executeForList(context);',
    'Q.records().select(Q.children().comment("Read").purpose("Review")).executeForList(context);',
    'first.auditAs("Approve").save(context); second.save(context);',
    'Q.records().comment("Read").purpose("Review").executeForList(context); Q.other().executeForList(context);',
    'const note = ".comment(\\"Read\\").purpose(\\"Review\\")"; Q.records().executeForList(context);',
    '// .comment("Read").purpose("Review")\nQ.records().executeForList(context);',
  ];
  for (const code of invalid) {
    assert.equal(runChecker(fence('typescript', code)).status, 1, code);
  }
  const python = runChecker(fence('python', '# .comment("Read").purpose("Review")\nQ.records().execute_for_list(context)'));
  assert.equal(python.status, 1, python.output);
});

test('allows a scoped negative example without exempting the following block', () => {
  const negative = '<!-- doc-contract-ignore: Intentionally tests rejection of missing query intent. -->\n';
  assert.equal(runChecker(negative + fence('swift', 'Q.records().executeForList(context)')).status, 0);
  assert.equal(runChecker(negative + fence('swift', 'Q.records().executeForList(context)') + '\n\n' +
    fence('swift', 'Q.records().executeForList(context)')).status, 1);
});

test('checks seven runtime React CodeBlocks as well as Markdown', () => {
  for (const [language, , , execute] of runtimeCases) {
    const result = runChecker('See the example in the site component.', {sources: {
      'src/example.tsx': `<CodeBlock language="${language}">{\`Q.records().${execute}(context)\`}</CodeBlock>`,
    }});
    assert.equal(result.status, 1, language);
    assert.match(result.output, /React .*query chain/);
  }
});

test('rejects contradictory multiline intent and schema prose', () => {
  for (const body of [
    '`purpose(...)` is the terminal builder method. Put all selections before it.',
    'Purpose transitions to the executable Request state, and a non-empty\ncomment must already exist.',
    'The verification must explicitly reconcile\n`GeneratedRuntimeModule.module.entities` before running.',
  ]) {
    const result = runChecker(body);
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /intent-order|schema-module/);
  }
  const valid = runChecker('Comment and purpose may appear in either order.\n\nDo not reconcile module.entities; use the complete module.');
  assert.equal(valid.status, 0, valid.output);
});

test('rejects generated API discovery but permits manifests and negative guidance', () => {
  const bad = runChecker("Inspect `q.go` and each entity's `request.go` for exact names.");
  assert.equal(bad.status, 1);
  assert.match(bad.output, /assist-discovery/);
  const dotnet = runChecker('Generated names are defined by `Q.cs`, `Requests/*Request.cs`, and `Models/*.cs`. Inspect those\nfiles before writing application code.');
  assert.equal(dotnet.status, 1);
  assert.match(dotnet.output, /assist-discovery/);
  const badCommand = runChecker(fence('bash', "rg 'Purpose|ExecuteForList|Save' generated/go-lib"));
  assert.equal(badCommand.status, 1);
  const valid = runChecker('Use Assist instead of reading generated library source.\n\n' +
    fence('bash', "rg 'teaql-|path = ' generated/app/Cargo.toml"));
  assert.equal(valid.status, 0, valid.output);
});

test('rejects obsolete publication placeholders and allows dated history', () => {
  for (const body of ['Once published, pin the official PyPI runtime.',
    'Until official coordinates exist, leave the installation command blank.']) {
    const result = runChecker(body);
    assert.equal(result.status, 1);
    assert.match(result.output, /published-runtime/);
  }
  assert.equal(runChecker('The historical guide said: Once published, pin the package.').status, 0);
});

test('transaction save_audited requires an audited entity in its own argument', () => {
  for (const code of ['transaction.save_audited(row).await?;', 'transaction.save_audited(row.audit_as(" ")).await?;']) {
    const result = runChecker('An explicit transaction still requires an audit reason.', {
      sources: {'static/examples/school/advanced/rust/main.rs': code},
    });
    assert.equal(result.status, 1); assert.match(result.output, /mutation-audit/);
  }
  const result = runChecker('An audited entity can be saved through the transaction capability.', {
    sources: {'static/examples/school/advanced/rust/main.rs': 'transaction.save_audited(row.audit_as("Revise School")).await?;'},
  });
  assert.equal(result.status, 0, result.output);
});
