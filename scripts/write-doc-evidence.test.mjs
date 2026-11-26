import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import test from 'node:test';

const writer = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  'write-doc-evidence.mjs',
);

function runWriter(extraEnvironment = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'teaql-doc-evidence-'));
  const result = spawnSync(process.execPath, [writer], {
    cwd: directory,
    encoding: 'utf8',
    env: {
      EVIDENCE_DIR: directory,
      ...extraEnvironment,
    },
  });

  const manifestPath = path.join(directory, 'manifest.json');
  const readmePath = path.join(directory, 'README.md');
  const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : null;
  const readme = fs.existsSync(readmePath)
    ? fs.readFileSync(readmePath, 'utf8')
    : null;

  fs.rmSync(directory, {recursive: true, force: true});
  return {
    status: result.status,
    output: `${result.stdout}${result.stderr}`,
    manifest,
    readme,
  };
}

test('writes schema v4 manifest and Markdown for successful outcomes', () => {
  const result = runWriter({
    GITHUB_REPOSITORY: 'teaql/teaql-io-site',
    GITHUB_WORKFLOW: 'Documentation build',
    GITHUB_RUN_ID: '1234',
    GITHUB_RUN_ATTEMPT: '2',
    GITHUB_SHA: 'abc123',
    GITHUB_REF: 'refs/heads/main',
    GITHUB_ACTOR: 'teaql-maintainer',
    RUNNER_OS: 'Linux',
    RUNNER_ARCH: 'X64',
    EVIDENCE_INSTALL_OUTCOME: 'success',
    EVIDENCE_CONTRACTS_OUTCOME: 'success',
    EVIDENCE_CONTRACT_TESTS_OUTCOME: 'success',
    EVIDENCE_CONFORMANCE_SNAPSHOT_OUTCOME: 'success',
    EVIDENCE_VERSIONS_OUTCOME: 'success',
    EVIDENCE_VERSION_TESTS_OUTCOME: 'success',
    EVIDENCE_WRITER_TESTS_OUTCOME: 'success',
    EVIDENCE_BUILD_OUTCOME: 'success',
  });

  assert.equal(result.status, 0, result.output);
  assert.equal(result.manifest.schemaVersion, 4);
  assert.equal(result.manifest.repository, 'teaql/teaql-io-site');
  assert.equal(result.manifest.runId, '1234');
  assert.equal(result.manifest.runAttempt, '2');
  assert.equal(result.manifest.actor, 'teaql-maintainer');
  assert.deepEqual(result.manifest.outcomes, {
    install: 'success',
    documentationContracts: 'success',
    documentationContractTests: 'success',
    conformanceSnapshot: 'success',
    latestVersions: 'success',
    latestVersionTests: 'success',
    documentationEvidenceTests: 'success',
    documentationBuild: 'success',
  });
  assert.match(result.readme, /Run \| 1234 attempt 2/);
  assert.match(result.readme, /Documentation evidence tests \| success/);
  assert.match(result.readme, /Conformance snapshot \| success/);
  assert.match(result.readme, /Docusaurus build \| success/);
});

test('uses explicit not-recorded values when CI outcomes are unavailable', () => {
  const result = runWriter();
  assert.equal(result.status, 0, result.output);
  assert.equal(result.manifest.schemaVersion, 4);
  assert.equal(result.manifest.repository, null);
  assert.equal(result.manifest.runId, null);
  assert.ok(
    Object.values(result.manifest.outcomes).every(
      (outcome) => outcome === 'not-recorded',
    ),
  );
  assert.match(result.readme, /Repository \| not-recorded/);
  assert.match(result.readme, /Documentation evidence tests \| not-recorded/);
});
