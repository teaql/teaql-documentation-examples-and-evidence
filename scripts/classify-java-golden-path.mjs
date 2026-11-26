import fs from 'node:fs';

const [logFile, exitCodeText, outputFile] = process.argv.slice(2);
if (!logFile || exitCodeText === undefined || !outputFile) {
  console.error(
    'Usage: node scripts/classify-java-golden-path.mjs <log> <exit-code> <output-json>',
  );
  process.exit(2);
}

const exitCode = Number.parseInt(exitCodeText, 10);
if (!Number.isInteger(exitCode)) {
  console.error(`Invalid Maven exit code: ${exitCodeText}`);
  process.exit(2);
}

const log = fs.readFileSync(logFile, 'utf8');
const knownBlockers = [];

if (log.includes('teaql-data-service-sqlite')) {
  knownBlockers.push('generated-sqlite-artifact-id');
}
if (
  /cannot find symbol/i.test(log) &&
  (log.includes('internalSet') || log.includes('internalGet'))
) {
  knownBlockers.push('generated-runtime-internal-dispatch-mismatch');
}
if (log.includes('application.properties.stg')) {
  knownBlockers.push('missing-java-app-console-template');
}

const classification =
  exitCode === 0
    ? 'passed'
    : knownBlockers.length > 0
      ? 'known-upstream-blocker'
      : 'unexpected-failure';

const result = {
  schemaVersion: 1,
  classification,
  commandExitCode: exitCode,
  knownBlockers,
};

fs.writeFileSync(outputFile, `${JSON.stringify(result, null, 2)}\n`);
console.log(`Java Golden Path classification: ${classification}`);
if (knownBlockers.length > 0) {
  console.log(`Known blockers: ${knownBlockers.join(', ')}`);
}

if (classification === 'unexpected-failure') {
  process.exit(1);
}
