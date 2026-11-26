import fs from 'node:fs';
import path from 'node:path';
import {
  parseLatestCargoRelease,
  parseGitHubTag,
  parseJsonVersion,
  parseMavenRelease,
  parseNugetPublishedRelease,
  parseTeaqlVersion,
  scanVersionPins,
  checkVersionTable,
} from './latest-versions-lib.mjs';

const endpoint = 'https://api.teaql.io/latest/version/';
const cargoIndex = 'https://index.crates.io/ca/rg/cargo-teaql';
const mavenMetadata =
  'https://maven.teaql.io/repository/maven-releases/io/teaql/teaql-maven-plugin/maven-metadata.xml';
const javaRuntimeMetadata =
  'https://maven.teaql.io/repository/maven-releases/io/teaql/teaql-core/maven-metadata.xml';
const rustRuntimeIndex = 'https://index.crates.io/te/aq/teaql-core';
const npmMetadata = 'https://registry.npmjs.org/@teaql/teaql/latest';
const pypiMetadata = 'https://pypi.org/pypi/teaql/json';
const nugetMetadata = "https://www.nuget.org/api/v2/FindPackagesById()?id='TeaQL.Core'";
const goTags = 'https://api.github.com/repos/teaql/teaql-golang/tags?per_page=20';
const swiftTags = 'https://api.github.com/repos/teaql/teaql-swift/tags?per_page=20';

async function fetchText(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(url, {signal: controller.signal});
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.text();
  } catch (error) {
    console.error(`Unable to read ${url}: ${error.message}`);
    process.exit(1);
  } finally {
    clearTimeout(timeout);
  }
}

const [
  body,
  cargoBody,
  mavenBody,
  javaRuntimeBody,
  rustRuntimeBody,
  npmBody,
  pypiBody,
  nugetBody,
  goBody,
  swiftBody,
] = await Promise.all([
  fetchText(endpoint),
  fetchText(cargoIndex),
  fetchText(mavenMetadata),
  fetchText(javaRuntimeMetadata),
  fetchText(rustRuntimeIndex),
  fetchText(npmMetadata),
  fetchText(pypiMetadata),
  fetchText(nugetMetadata),
  fetchText(goTags),
  fetchText(swiftTags),
]);

let versions;
let cargoTeaql;
let mavenPlugin;
let published;
try {
  versions = {
    generator: parseTeaqlVersion(body, 'Generator Server'),
    java: parseTeaqlVersion(body, 'teaql-java'),
    rust: parseTeaqlVersion(body, 'teaql-rs'),
    go: parseTeaqlVersion(body, 'teaql-golang'),
    python: parseTeaqlVersion(body, 'teaql-python'),
    dotnet: parseTeaqlVersion(body, 'teaql-dotnet'),
    typescript: parseTeaqlVersion(body, 'teaql-ts'),
    swift: parseTeaqlVersion(body, 'teaql-swift'),
  };
  cargoTeaql = parseLatestCargoRelease(cargoBody);
  mavenPlugin = parseMavenRelease(mavenBody);
  published = {
    java: parseMavenRelease(javaRuntimeBody),
    rust: parseLatestCargoRelease(rustRuntimeBody),
    go: parseGitHubTag(goBody, 'Go GitHub tags'),
    python: parseJsonVersion(pypiBody, 'PyPI'),
    dotnet: parseNugetPublishedRelease(nugetBody),
    typescript: parseJsonVersion(npmBody, 'npm'),
    swift: parseGitHubTag(swiftBody, 'Swift GitHub tags'),
  };
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const expectations = [
  ['docs/reference/compatibility-matrix.md', versions.generator, 'Generator Server'],
  ['docs/reference/compatibility-matrix.md', versions.java, 'teaql-java'],
  ['docs/reference/compatibility-matrix.md', versions.rust, 'teaql-rs'],
  ['docs/reference/changelog.md', versions.generator, 'Generator Server'],
  ['docs/reference/changelog.md', versions.java, 'teaql-java'],
  ['docs/reference/changelog.md', versions.rust, 'teaql-rs'],
  ['docs/languages/java/advanced/overview.md', versions.java, 'teaql-java'],
  ['docs/languages/rust/advanced/overview.md', versions.rust, 'teaql-rs'],
  ['docs/reference/compatibility-matrix.md', cargoTeaql, 'cargo-teaql'],
  ['docs/reference/compatibility-matrix.md', mavenPlugin, 'TeaQL Maven plugin'],
  ['docs/reference/changelog.md', cargoTeaql, 'cargo-teaql'],
  ['docs/reference/changelog.md', mavenPlugin, 'TeaQL Maven plugin'],
  ['docs/reference/client-tools-cheat-sheet.md', cargoTeaql, 'cargo-teaql'],
  ['docs/reference/client-tools-cheat-sheet.md', mavenPlugin, 'TeaQL Maven plugin'],
  ['docs/languages/rust/advanced/client-tools/cargo-cli.md', cargoTeaql, 'cargo-teaql'],
  ['docs/core/getting-started/generate-java-package.md', mavenPlugin, 'TeaQL Maven plugin'],
];

const failures = checkVersionTable(fs.readFileSync('docs/reference/latest-versions.md', 'utf8'), [
  ['Generator Server', versions.generator, null],
  ...Object.entries({java: 'Java', rust: 'Rust', go: 'Go', python: 'Python', dotnet: '.NET', typescript: 'TypeScript', swift: 'Swift'})
    .map(([runtime, label]) => [`${label} runtime`, versions[runtime], published[runtime]]),
  ['cargo-teaql', 'Not reported', cargoTeaql],
  ['TeaQL Maven plugin', 'Not reported', mavenPlugin],
]);
for (const [file, expected, component] of expectations) {
  const source = fs.readFileSync(file, 'utf8');
  if (!source.includes(expected)) {
    failures.push(`${file} does not contain latest ${component} version ${expected}.`);
  }
}

const maintainedRoots = ['docs', 'src'];
const maintainedExtensions = new Set(['.md', '.mdx', '.js', '.jsx', '.ts', '.tsx']);

function maintainedFiles(root) {
  return fs.readdirSync(root, {withFileTypes: true}).flatMap((entry) => {
    const file = path.join(root, entry.name);
    if (entry.isDirectory()) {
      return maintainedFiles(file);
    }
    return maintainedExtensions.has(path.extname(entry.name)) ? [file] : [];
  });
}

for (const file of maintainedRoots.flatMap(maintainedFiles)) {
  const source = fs.readFileSync(file, 'utf8');
  failures.push(
    ...scanVersionPins(file, source, {
      ...versions,
      cargoTeaql,
      mavenPlugin,
    }),
  );
}

if (failures.length > 0) {
  console.error('Latest TeaQL version check failed:\n');
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  `Latest TeaQL versions confirmed: generator=${versions.generator}, java=${versions.java} (published ${published.java}), rust=${versions.rust} (published ${published.rust}), go=${published.go}, python=${published.python}, dotnet=${published.dotnet}, typescript=${published.typescript}, swift=${published.swift}, cargo-teaql=${cargoTeaql}, maven-plugin=${mavenPlugin}`,
);
