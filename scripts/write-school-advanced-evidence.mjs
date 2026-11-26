import {checkWorkers, checkTransactionSnapshot, checkRollbackOrder} from "./school-transactions.mjs";
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {assertAdvancedSnapshots, evaluateAdvancedReports, assertAdvancedCatalog} from './school-advanced.mjs';
import {assertSameRuntimeSource, qualification} from './school-runtime-source.mjs';

const root = path.resolve(import.meta.dirname, '..');
const sha = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const target = path.join(root, 'static/examples/school/advanced/verification-transactions-2026-10-27.json');
const expected = JSON.parse(fs.readFileSync(path.join(root, 'static/examples/school/advanced/expectations.json')));
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'static/examples/school/advanced/scenario-catalog.json')));
assertAdvancedCatalog(catalog, expected);
const inputs = ['model.xml', 'advanced/fixture.json', 'advanced/expectations.json', 'advanced/check_database.py',
  'advanced/scenario-catalog.json', 'advanced/pagination-runtime-fixes-2026-10-27.json', 'advanced/pagination-runtime-tests-2026-10-27.json', 'advanced/assist-pagination-2026-10-27.json', 'advanced/assist-transactions-2026-10-27.json']
  .map(file => `static/examples/school/${file}`).concat(['scripts/school-transactions.mjs', 'scripts/school-advanced.mjs',
    ...['java', 'rust', 'typescript', 'python', 'golang', 'dotnet', 'swift'].map(l => `static/examples/school/advanced/transaction-assist/${l}.md`), 'scripts/school-examples.mjs', 'scripts/school-runtime-source.mjs',
    'scripts/school-typescript-resolution.mjs', 'scripts/school-extra-runtimes.mjs', 'scripts/school-runtime-archive.py',
    ...['rust-continuous-observation', 'python-continuous-pagination', 'dotnet-continuous-pagination', 'go-id-set-observation'].map(n => `static/examples/school/advanced/runtime-fixes/${n}.patch`), 'static/examples/school/advanced/runtime-fixes/typescript-deleted-rows.patch',
    'static/examples/school/advanced/typescript-runtime-tests-2026-10-27.json',
    'static/examples/school/advanced/runtime-fixes/go-relation-query-isolation.patch',
    'static/examples/school/advanced/go-runtime-tests-2026-10-27.json']);
const files = {java: 'SchoolCheck.java', rust: 'main.rs', typescript: 'main.ts', python: 'main.py', go: 'main.go', dotnet: 'Program.cs', swift: 'main.swift'};
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const clean = text => text.replaceAll(root, '${SITE}').replaceAll(path.dirname(root), '${WORKSPACE}');

if (process.argv.includes('--check')) {
  const receipt = read(target);
  assert.equal(receipt.totalAssertions, catalog.cases.length * Object.keys(files).length, 'Receipt omitted scenarios');
  assert.equal(receipt.passedAssertions, Object.values(receipt.runtimes).reduce((n, r) => n + r.passed, 0));
  for (const [file, hash] of Object.entries(receipt.inputs)) {
    if (sha(path.join(root, file)) !== hash) throw new Error(`Advanced receipt input changed: ${file}; rerun the suite`);
  }
  for (const [language, file] of Object.entries(files)) {
    if (sha(path.join(root, 'static/examples/school/advanced', language, file)) !== receipt.runtimes[language].build.applicationSources[file])
      throw new Error(`Advanced receipt source changed: ${language}; rebuild and rerun`);
  }
  console.log('Advanced School receipt matches current sources and oracle.');
} else {
  const source = path.resolve(process.argv[2] || 'artifacts/school-advanced/2026-10-27');
  const versions = {java: '1.555-RELEASE', rust: '5.0.7', typescript: '0.3.1', python: '0.3.1', go: 'workspace', dotnet: '0.3.1', swift: '0.3.1'};
  const runtimes = {};
  for (const [language, file] of Object.entries(files)) {
    const dir = path.join(source, language === 'go' ? 'golang' : language);
    const generation = read(path.join(dir, 'generation.json'));
    const build = read(path.join(dir, 'build.json'));
    const verification = read(path.join(dir, 'verification.json'));
    if (build.status !== 'PASS' || verification.suite !== 'advanced' || !verification.generatedFilesUnchanged)
      throw new Error(`${language}: missing complete advanced build or library-integrity evidence`);
    if (generation.modelSha256 !== sha(path.join(root, 'static/examples/school/model.xml')))
      throw new Error(`${language}: different School model`);
    if (build.applicationSources[file] !== sha(path.join(root, 'static/examples/school/advanced', language, file)))
      throw new Error(`${language}: source changed after build`);
    assert.deepEqual(Object.keys(verification.cases).sort(), catalog.cases.map(c => c.id).sort(), `${language}: missing or extra scenario evidence`);
    assert.equal(verification.phaseResults.length, verification.phases.length, `${language}: missing phase evidence`);
    for (const phase of ['query', 'read-delete']) {
      const evidence = verification.phaseResults.find(p => p.phase === phase);
      assert.deepEqual(evidence.runs.map(r => r.scenario).sort(), Object.keys(expected[phase]).sort(), `${language}: read scenarios were not isolated`);
    }
    assertAdvancedSnapshots(verification.snapshots);
    assert.deepEqual(verification.transactionResults.map(c => c.scenario).sort(), Object.keys(expected.transaction).sort());
    for (const item of verification.transactionResults) {
      if (item.status !== 'PASS') continue;
      assert(item.logs.length >= 3, `${language}/${item.scenario}: missing native/clone/database logs`);
      for (const record of item.logs) assert.equal(sha(path.join(source, record.log)), record.sha256, 'Transaction log changed');
      checkTransactionSnapshot(item.before, item.after, item.scenario, item.workers);
      assert.deepEqual(item.before, verification.snapshots[2], 'Mutation suite used a different seeded fixture');
      if (item.scenario === 'transaction-rollback') {
        const native = item.logs.find(l => l.label === `${language}-${item.scenario}`);
        assert.deepEqual(checkRollbackOrder(fs.readFileSync(path.join(source, native.log), 'utf8')), item.writeOrder);
      }
      if (item.workers) {
        assert.deepEqual(item.ready, [{observedVersion: 1}, {observedVersion: 1}]);
        checkWorkers(item.workers, item.scenario);
      }
    }
    for (const [phase, cases] of Object.entries(expected)) {
      const log = Object.entries(verification.scenarioResults[phase] || {}).map(([name, value]) =>
        'SCHOOL_CASE ' + JSON.stringify({case: name, value})).join('\n');
      const evaluated = evaluateAdvancedReports(log, phase, expected);
      for (const name of Object.keys(cases)) {
        if (evaluated.cases[name].status !== verification.cases[name]?.status)
          throw new Error(`${language}/${name}: receipt disagrees with actual result`);
      }
    }
    assertSameRuntimeSource(build.runtimeSource, verification.runtimeSource);
    if (verification.qualification !== qualification(build.runtimeSource)) throw new Error(`${language}: incorrect source qualification`);
    if (build.runtimeSource.kind === 'workspace') {
      const testRecord = language === 'typescript' ? read(path.join(root, `static/examples/school/advanced/typescript-runtime-tests-2026-10-27.json`)) : read(path.join(root, 'static/examples/school/advanced/pagination-runtime-tests-2026-10-27.json')).runtimes[language];
      const {path: checkout, ...identity} = build.runtimeSource;
      assert.deepEqual(testRecord.runtimeSource, identity, `${language}: runtime tests used different source`);
      assert.equal(testRecord.qualification, verification.qualification, `${language}: test qualification disagrees`);
    }
    if (language === 'typescript' && build.runtimeSource.kind === 'workspace') {
      if (!/^[0-9a-f]{64}$/.test(build.runtimePackage?.archiveSha256 || '')
          || build.runtimePackage.packageSha256 !== build.runtimeResolution?.packageSha256)
        throw new Error('TypeScript workspace package lacks verified artifact identity');
    }
    runtimes[language] = {resolvedRuntime: build.runtimeSource.kind === 'workspace' ? 'workspace' : versions[language], generation, build, verification,
      passed: Object.values(verification.cases).filter(c => c.status === 'PASS').length,
      total: Object.values(expected).reduce((n, cases) => n + Object.keys(cases).length, 0)};
  }
  const receipt = {schemaVersion: 2, recordedOn: '2026-10-27', suite: 'advanced', provider: 'SQLite',
    client: 'cargo-teaql 2.0.14', generatorVersionSnapshot: fs.readFileSync(path.join(source, 'generator-versions.md'), 'utf8'),
    earlierReceipt: '/examples/school/advanced/verification-pagination-2026-10-27.json',
    publishedFailureReceipt: '/examples/school/advanced/verification-2026-10-27.json',
    scenarioCatalog: '/examples/school/advanced/scenario-catalog.json',
    discoveryEvidence: '/examples/school/advanced/assist-transactions-2026-10-27.json',
    additionalScenariosPerRuntime: catalog.cases.filter(c => c.stage === 'transactions').length,
    remainingGaps: catalog.remainingGaps,
    paginationRuntimeFixes: read(path.join(root, 'static/examples/school/advanced/pagination-runtime-fixes-2026-10-27.json')),
    paginationRuntimeTests: '/examples/school/advanced/pagination-runtime-tests-2026-10-27.json',
    runtimeFixes: {typescript: {baseCommit: 'e87b5d843a1bc2ae5f677f402b6b3177a7d40b50',
      patch: '/examples/school/advanced/runtime-fixes/typescript-deleted-rows.patch',
      status: 'workspace-pending-release', regressionTests: 'tests/sql-deleted-rows.test.ts',
      testEvidence: '/examples/school/advanced/typescript-runtime-tests-2026-10-27.json'},
      go: {baseCommit: 'aed59b7babb30008e22a95f1234785d57f1797d2',
        patch: '/examples/school/advanced/runtime-fixes/go-relation-query-isolation.patch',
        status: 'workspace-pending-release', regressionTests: 'provider/sqlite/school_relation_probe_test.go',
        testEvidence: '/examples/school/advanced/go-runtime-tests-2026-10-27.json',
        priorFailure: '/examples/school/advanced/failures/go-filtered-children-workspace-2026-10-27.log'}},
    qualificationSummary: Object.fromEntries(['published-runtime', 'workspace-pending-release'].map(value =>
      [value, Object.values(runtimes).filter(runtime => runtime.verification.qualification === value).length])),
    runtimeCoverage: '7/7', passedSuites: Object.values(runtimes).filter(r => r.verification.status === 'PASS').length,
    passedAssertions: Object.values(runtimes).reduce((n, r) => n + r.passed, 0), totalAssertions: catalog.cases.length * Object.keys(runtimes).length,
    inputs: Object.fromEntries(inputs.map(file => [file, sha(path.join(root, file))])),
    generatorAssist: {status: 'workspace-tested-pending-deployment',
      tests: 'AdvancedQueryAssistTest, TemplatePreviewServiceTest',
      note: 'Seven-language graph access and rollback guidance was validated with local generator tests and compiled School examples. Public Assist has not been redeployed; earlier pagination guidance is retained.'},
    limits: ['Local native execution, not a recorded remote CI run', 'SQLite only', 'Two-process SQLite concurrency and stale-child graph rollback; no sustained stress, cancellation or commit-fault injection',
      'Workspace fixes in Go, Rust, Python and .NET require releases; Java and Swift use published runtimes', 'TypeScript workspace success does not certify published 0.3.1; the earlier failing receipt is preserved'],
    runtimes};
  fs.writeFileSync(target, clean(JSON.stringify(receipt, null, 2)) + '\n');
  console.log(`Advanced receipt: ${receipt.passedAssertions}/${receipt.totalAssertions} assertions; ${receipt.passedSuites}/7 complete suites.`);
}
