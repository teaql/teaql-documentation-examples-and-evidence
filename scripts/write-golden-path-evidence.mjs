import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const outputDir = process.env.EVIDENCE_DIR;
const modelFile = process.env.EVIDENCE_MODEL;
const stack = process.env.EVIDENCE_STACK;

if (!outputDir || !modelFile || !stack) {
  console.error('EVIDENCE_DIR, EVIDENCE_MODEL, and EVIDENCE_STACK are required.');
  process.exit(2);
}

fs.mkdirSync(outputDir, {recursive: true});
const model = fs.readFileSync(modelFile);
const outcomes = Object.fromEntries(
  Object.entries(process.env)
    .filter(([key]) => key.startsWith('EVIDENCE_OUTCOME_'))
    .map(([key, value]) => [
      key.slice('EVIDENCE_OUTCOME_'.length).toLowerCase(),
      value || 'not-recorded',
    ]),
);

const evidence = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  stack,
  repository: process.env.GITHUB_REPOSITORY || null,
  workflow: process.env.GITHUB_WORKFLOW || null,
  runId: process.env.GITHUB_RUN_ID || null,
  runAttempt: process.env.GITHUB_RUN_ATTEMPT || null,
  sha: process.env.GITHUB_SHA || null,
  ref: process.env.GITHUB_REF || null,
  runner: {
    os: process.env.RUNNER_OS || process.platform,
    architecture: process.env.RUNNER_ARCH || process.arch,
    node: process.version,
  },
  model: {
    path: modelFile,
    sha256: crypto.createHash('sha256').update(model).digest('hex'),
  },
  expectedVersions: {
    generator: process.env.TEAQL_GENERATOR_VERSION || null,
    java: process.env.TEAQL_JAVA_VERSION || null,
    rust: process.env.TEAQL_RUST_VERSION || null,
    cargoTeaql: process.env.CARGO_TEAQL_VERSION || null,
    mavenPlugin: process.env.TEAQL_MAVEN_PLUGIN_VERSION || null,
  },
  outcomes,
};

fs.writeFileSync(
  path.join(outputDir, 'manifest.json'),
  `${JSON.stringify(evidence, null, 2)}\n`,
);
console.log(`Wrote ${stack} Golden Path evidence manifest to ${outputDir}.`);
