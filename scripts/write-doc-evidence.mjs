import fs from 'node:fs';
import path from 'node:path';

const evidenceDir = process.env.EVIDENCE_DIR || 'artifacts/docs-evidence';
fs.mkdirSync(evidenceDir, {recursive: true});

const evidence = {
  schemaVersion: 4,
  generatedAt: new Date().toISOString(),
  repository: process.env.GITHUB_REPOSITORY || null,
  workflow: process.env.GITHUB_WORKFLOW || null,
  runId: process.env.GITHUB_RUN_ID || null,
  runAttempt: process.env.GITHUB_RUN_ATTEMPT || null,
  sha: process.env.GITHUB_SHA || null,
  ref: process.env.GITHUB_REF || null,
  actor: process.env.GITHUB_ACTOR || null,
  runner: {
    os: process.env.RUNNER_OS || process.platform,
    architecture: process.env.RUNNER_ARCH || process.arch,
    node: process.version,
  },
  outcomes: {
    install: process.env.EVIDENCE_INSTALL_OUTCOME || 'not-recorded',
    documentationContracts:
      process.env.EVIDENCE_CONTRACTS_OUTCOME || 'not-recorded',
    documentationContractTests:
      process.env.EVIDENCE_CONTRACT_TESTS_OUTCOME || 'not-recorded',
    conformanceSnapshot:
      process.env.EVIDENCE_CONFORMANCE_SNAPSHOT_OUTCOME || 'not-recorded',
    latestVersions: process.env.EVIDENCE_VERSIONS_OUTCOME || 'not-recorded',
    latestVersionTests:
      process.env.EVIDENCE_VERSION_TESTS_OUTCOME || 'not-recorded',
    documentationEvidenceTests:
      process.env.EVIDENCE_WRITER_TESTS_OUTCOME || 'not-recorded',
    documentationBuild: process.env.EVIDENCE_BUILD_OUTCOME || 'not-recorded',
  },
};

fs.writeFileSync(
  path.join(evidenceDir, 'manifest.json'),
  `${JSON.stringify(evidence, null, 2)}\n`,
);

const display = (value) => value || 'not-recorded';
const markdown = `# Documentation CI Evidence

| Field | Value |
|---|---|
| Generated at | ${display(evidence.generatedAt)} |
| Repository | ${display(evidence.repository)} |
| Workflow | ${display(evidence.workflow)} |
| Run | ${display(evidence.runId)} attempt ${display(evidence.runAttempt)} |
| Commit | ${display(evidence.sha)} |
| Ref | ${display(evidence.ref)} |
| Runner | ${display(evidence.runner.os)} ${display(evidence.runner.architecture)}, Node ${display(evidence.runner.node)} |

## Outcomes

| Step | Outcome |
|---|---|
| npm install | ${evidence.outcomes.install} |
| Documentation contracts | ${evidence.outcomes.documentationContracts} |
| Documentation contract tests | ${evidence.outcomes.documentationContractTests} |
| Conformance snapshot | ${evidence.outcomes.conformanceSnapshot} |
| Latest versions | ${evidence.outcomes.latestVersions} |
| Latest-version tests | ${evidence.outcomes.latestVersionTests} |
| Documentation evidence tests | ${evidence.outcomes.documentationEvidenceTests} |
| Docusaurus build | ${evidence.outcomes.documentationBuild} |

See the adjacent log files for complete console output. A successful build
directory is included in the same workflow artifact.
`;

fs.writeFileSync(path.join(evidenceDir, 'README.md'), markdown);
console.log(`Wrote documentation evidence manifest to ${evidenceDir}.`);
