import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseLatestCargoRelease,
  parseGitHubTag,
  parseJsonVersion,
  parseMavenRelease,
  parseNugetRelease,
  parseNugetPublishedRelease,
  parseTeaqlVersion,
  scanVersionPins,
  checkVersionTable,
} from './latest-versions-lib.mjs';

const expected = {
  java: '1.525-RELEASE',
  rust: '4.1.1',
  typescript: '0.3.1',
  python: '0.3.1',
  go: 'v0.3.1',
  dotnet: '0.3.1',
  swift: '0.3.1',
  cargoTeaql: '2.0.8',
  mavenPlugin: '1.1.0',
};

test('parses TeaQL component rows from the official Markdown shape', () => {
  const body = `
| Component | Version |
|---|---|
| **Generator Server** | \`20260710.110004\` |
| **teaql-java** | \`1.525-RELEASE\` |
| **teaql-rs** | \`4.1.1\` |
| **teaql-ts** | \`0.3.1\` |
| **teaql-python** | \`0.3.1\` |
| **teaql-golang** | \`v0.3.1\` |
| **teaql-dotnet** | \`0.3.1\` |
| **teaql-swift** | \`0.3.1\` |
`;
  assert.equal(parseTeaqlVersion(body, 'Generator Server'), '20260710.110004');
  assert.equal(parseTeaqlVersion(body, 'teaql-java'), expected.java);
  assert.equal(parseTeaqlVersion(body, 'teaql-rs'), expected.rust);
  for (const [runtime, component] of Object.entries({typescript: 'teaql-ts', python: 'teaql-python', go: 'teaql-golang', dotnet: 'teaql-dotnet', swift: 'teaql-swift'})) {
    assert.equal(parseTeaqlVersion(body, component), expected[runtime]);
  }
  assert.throws(
    () => parseTeaqlVersion(body, 'missing-component'),
    /did not contain a missing-component row/,
  );
});

test('selects the newest non-yanked cargo-teaql release', () => {
  const body = [
    JSON.stringify({vers: '2.0.7', yanked: false}),
    JSON.stringify({vers: '2.0.8-bad', yanked: true}),
    JSON.stringify({vers: '2.0.8', yanked: false}),
  ].join('\n');
  assert.equal(parseLatestCargoRelease(body), expected.cargoTeaql);
  assert.throws(
    () => parseLatestCargoRelease(JSON.stringify({vers: '2.0.8', yanked: true})),
    /non-yanked cargo-teaql release/,
  );
});

test('parses the Maven release element and rejects missing metadata', () => {
  assert.equal(
    parseMavenRelease('<metadata><versioning><release>1.1.0</release></versioning></metadata>'),
    expected.mavenPlugin,
  );
  assert.throws(() => parseMavenRelease('<metadata/>'), /did not contain a release version/);
});

test('parses npm and PyPI package JSON versions', () => {
  assert.equal(parseJsonVersion('{"version":"0.2.8"}', 'npm'), '0.2.8');
  assert.equal(parseJsonVersion('{"info":{"version":"0.2.7"}}', 'PyPI'), '0.2.7');
  assert.throws(() => parseJsonVersion('{}', 'npm'), /did not contain a package version/);
  assert.throws(() => parseJsonVersion('nope', 'PyPI'), /did not return valid JSON/);
});

test('selects the latest stable NuGet release', () => {
  const body = JSON.stringify({versions: ['0.2.6', '0.2.7-beta.1', '0.2.7']});
  assert.equal(parseNugetRelease(body), '0.2.7');
  assert.throws(() => parseNugetRelease('{"versions":[]}'), /stable TeaQL.Core version/);
});

test('uses the explicitly published latest stable NuGet entry, not feed order or a stale index', () => {
  const entry = (version, latest = false, prerelease = false, id = 'TeaQL.Core') =>
    `<entry><d:Id>${id}</d:Id><d:Version>${version}</d:Version><d:IsLatestVersion m:type="Edm.Boolean">${latest}</d:IsLatestVersion><d:IsPrerelease m:type="Edm.Boolean">${prerelease}</d:IsPrerelease></entry>`;
  const feed = `<feed>${entry('0.5.0', true)}${entry('0.6.0-preview.1', false, true)}${entry('0.4.0')}</feed>`;
  assert.equal(parseNugetPublishedRelease(feed), '0.5.0');
  assert.equal(parseNugetRelease('{"versions":["0.3.1","0.4.0"]}'), '0.4.0');
  for (const invalid of ['<feed/>', 'not XML', entry('0.6.0-preview.1', true, true),
    entry('0.5.0', true, false, 'Another.Package'), entry('0.5.0', true) + entry('0.6.0', true)]) {
    assert.throws(() => parseNugetPublishedRelease(invalid), /exactly one latest stable TeaQL.Core version/);
  }
});

test('selects the first stable GitHub release tag', () => {
  const body = JSON.stringify([{name: 'v0.2.8-beta.1'}, {name: 'v0.2.7'}]);
  assert.equal(parseGitHubTag(body, 'Go tags'), 'v0.2.7');
  assert.throws(() => parseGitHubTag('[]', 'Swift tags'), /stable release tag/);
});

test('accepts current Cargo, Maven, Java, and Rust operational pins', () => {
  const source = `
cargo install cargo-teaql --version 2.0.8
mvn io.teaql:teaql-maven-plugin:1.1.0:generate
<dependency>
  <groupId>io.teaql</groupId>
  <artifactId>teaql-core</artifactId>
  <version>1.525-RELEASE</version>
</dependency>
teaql-runtime = "4.1.1"
teaql-provider-sqlite = { version = "4.1.1", features = ["bundled"] }
teaql-tool-core = "1.0.0"
`;
  assert.deepEqual(scanVersionPins('guide.md', source, expected), []);
});

test('reports every stale operational pin with its source line', () => {
  const source = `cargo install cargo-teaql --version 1.9.0
mvn io.teaql:teaql-maven-plugin:0.9.0:generate
<dependency>
  <groupId>io.teaql</groupId>
  <artifactId>teaql-core</artifactId>
  <version>1.500-RELEASE</version>
</dependency>
teaql-runtime = "3.2.2"
teaql-provider-sqlite = { version = "3.2.2" }
teaql-tool-core = "1.0.0"
`;
  const failures = scanVersionPins('guide.md', source, expected);
  assert.equal(failures.length, 5);
  assert.match(failures[0], /guide\.md:1 uses cargo-teaql 1\.9\.0/);
  assert.match(failures[1], /guide\.md:2 uses TeaQL Maven plugin 0\.9\.0/);
  assert.match(failures[2], /guide\.md:3 uses io\.teaql:teaql-core 1\.500-RELEASE/);
  assert.match(failures[3], /guide\.md:8 uses teaql-runtime 3\.2\.2/);
  assert.match(failures[4], /guide\.md:9 uses teaql-provider-sqlite 3\.2\.2/);
});

test('validates each generator and registry table cell separately', () => {
  const table = `| Component | Selected | Published |
| TypeScript runtime | \`0.3.0\` | \`0.3.1\` |
| Python runtime | \`0.3.1\` | \`0.3.1\` |`;
  assert.deepEqual(checkVersionTable(table, [
    ['TypeScript runtime', '0.3.0', '0.3.1'], ['Python runtime', '0.3.1', '0.3.1'],
  ]), []);
  const failures = checkVersionTable(table, [['TypeScript runtime', '0.3.1', '0.3.2']]);
  assert.equal(failures.length, 2);
  assert.match(failures[0], /TypeScript runtime generator selection/);
  assert.match(failures[1], /TypeScript runtime published release/);
  assert.equal(checkVersionTable(table, [['Go runtime', 'v0.3.1', 'v0.3.1']]).length, 1);
  assert.equal(checkVersionTable(table + '\n| Python runtime | 0.3.1 | 0.3.1 |',
    [['Python runtime', '0.3.1', '0.3.1']]).length, 1);
});

test('checks operational pins for the other five runtimes', () => {
  const examples = [
    ['go', 'go mod download -json github.com/teaql/teaql-golang@v0.3.1'],
    ['go', 'require github.com/teaql/teaql-golang v0.3.1'],
    ['typescript', 'npm install @teaql/teaql@0.3.1'],
    ['typescript', '"@teaql/teaql": "^0.3.1"'],
    ['typescript', '"teaql-ts": "npm:@teaql/teaql@0.3.1"'],
    ['python', 'python -m pip install "teaql[sqlite]==0.3.1"'],
    ['python', 'dependencies = ["teaql~=0.3.1"]'],
    ['dotnet', 'dotnet add package TeaQL.Core --version 0.3.1'],
    ['dotnet', '<PackageReference Include="TeaQL.Core" Version="0.3.1" />'],
    ['dotnet', '<PackageVersion Version="0.3.1" Include="TeaQL.Core" />'],
    ['swift', '.package(url: "https://github.com/teaql/teaql-swift.git", from: "0.3.1")'],
    ['swift', '.package(\nurl: "https://github.com/teaql/teaql-swift",\nexact: "0.3.1")'],
  ];
  for (const [runtime, source] of examples) {
    assert.deepEqual(scanVersionPins('guide.md', source, expected), [], source);
    const failures = scanVersionPins('guide.md', '\n' + source.replaceAll('0.3.1', '0.1.4'), expected);
    assert.equal(failures.length, 1, source);
    assert.match(failures[0], new RegExp(`guide.md:2 uses ${runtime} `));
  }
});

test('does not confuse provider packages or manifest-selected variables with runtime pins', () => {
  const source = `go mod download "github.com/teaql/teaql-golang@$teaql_runtime_version"
python -m pip install aiosqlite==0.22.1
"@other/runtime": "0.1.4"
<PackageReference Include="Microsoft.Data.Sqlite" Version="8.0.29" />
<PackageReference Include="TeaQL.Core" Version="$(TeaQLVersion)" />
.package(url: "https://github.com/other/runtime", from: "0.1.4")`;
  assert.deepEqual(scanVersionPins('guide.md', source, expected), []);
});
