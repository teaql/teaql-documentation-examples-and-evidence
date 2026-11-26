export function parseTeaqlVersion(body, component) {
  const escaped = component.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `\\|\\s*\\*\\*${escaped}\\*\\*\\s*\\|\\s*\\x60([^\\x60]+)\\x60\\s*\\|`,
  );
  const match = pattern.exec(body);
  if (!match) {
    throw new Error(`Version endpoint did not contain a ${component} row.`);
  }
  return match[1];
}

export function parseLatestCargoRelease(body) {
  const releases = body
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((release) => !release.yanked);
  const version = releases.at(-1)?.vers;
  if (!version) {
    throw new Error('crates.io index did not contain a non-yanked cargo-teaql release.');
  }
  return version;
}

export function parseMavenRelease(body) {
  const version = /<release>([^<]+)<\/release>/.exec(body)?.[1];
  if (!version) {
    throw new Error('TeaQL Maven metadata did not contain a release version.');
  }
  return version;
}

export function parseJsonVersion(body, sourceName) {
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new Error(`${sourceName} did not return valid JSON.`);
  }
  const version = payload.version ?? payload.info?.version;
  if (typeof version !== 'string' || version.length === 0) {
    throw new Error(`${sourceName} did not contain a package version.`);
  }
  return version;
}

export function parseNugetRelease(body) {
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new Error('NuGet did not return valid JSON.');
  }
  const versions = payload.versions?.filter((version) => !version.includes('-')) ?? [];
  const version = versions.at(-1);
  if (!version) {
    throw new Error('NuGet did not contain a stable TeaQL.Core version.');
  }
  return version;
}

// NuGet's published-package feed can precede regional flat-container indexes.
// Require the feed's explicit latest stable entry; do not infer compatibility.
export function parseNugetPublishedRelease(body) {
  const versions = [...body.matchAll(/<entry\b[\s\S]*?<\/entry>/g)]
    .map(([entry]) => entry)
    .filter(entry => /<d:Id>TeaQL\.Core<\/d:Id>/.test(entry)
      && /<d:IsLatestVersion\b[^>]*>true<\/d:IsLatestVersion>/.test(entry)
      && /<d:IsPrerelease\b[^>]*>false<\/d:IsPrerelease>/.test(entry))
    .map(entry => /<d:Version>(\d+\.\d+\.\d+(?:\.\d+)?)<\/d:Version>/.exec(entry)?.[1]);
  if (versions.length !== 1 || !versions[0]) {
    throw new Error('NuGet published feed must identify exactly one latest stable TeaQL.Core version.');
  }
  return versions[0];
}

export function parseGitHubTag(body, sourceName) {
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new Error(`${sourceName} did not return valid JSON.`);
  }
  const version = payload.find((tag) => /^v?\d+\.\d+\.\d+$/.test(tag.name))?.name;
  if (!version) {
    throw new Error(`${sourceName} did not contain a stable release tag.`);
  }
  return version;
}

function lineNumber(source, offset) {
  return source.slice(0, offset).split('\n').length;
}

export function checkVersionTable(source, components) {
  const failures = [];
  const rows = source.split('\n').map((line) => line.trim().split('|').slice(1, -1)
    .map((cell) => cell.trim().replaceAll('`', '')));
  for (const [label, selected, published] of components) {
    const matches = rows.filter((row) => row[0] === label);
    if (matches.length !== 1) {
      failures.push(`Latest Versions must contain exactly one ${label} row.`);
      continue;
    }
    for (const [column, expected, description] of [[1, selected, 'generator selection'], [2, published, 'published release']]) {
      if (expected !== null && matches[0][column] !== expected) {
        failures.push(`Latest Versions ${label} ${description} is ${matches[0][column]}; expected ${expected}.`);
      }
    }
  }
  return failures;
}

export function scanVersionPins(file, source, expected) {
  const failures = [];
  const mismatch = (offset, component, actual, version) => {
    failures.push(
      `${file}:${lineNumber(source, offset)} uses ${component} ${actual}; latest is ${version}.`,
    );
  };

  for (const match of source.matchAll(
    /cargo\s+install\s+cargo-teaql\s+--version\s+([^\s`"']+)/g,
  )) {
    if (match[1] !== expected.cargoTeaql) {
      mismatch(match.index, 'cargo-teaql', match[1], expected.cargoTeaql);
    }
  }

  for (const match of source.matchAll(/io\.teaql:teaql-maven-plugin:([^:\s`"']+):/g)) {
    if (match[1] !== expected.mavenPlugin) {
      mismatch(
        match.index,
        'TeaQL Maven plugin',
        match[1],
        expected.mavenPlugin,
      );
    }
  }

  for (const match of source.matchAll(/<dependency>[\s\S]*?<\/dependency>/g)) {
    const block = match[0];
    if (!/<groupId>\s*io\.teaql\s*<\/groupId>/.test(block)) {
      continue;
    }
    const artifact = /<artifactId>\s*(teaql[^<\s]*)\s*<\/artifactId>/.exec(block)?.[1];
    const actual = /<version>\s*([^<\s]+)\s*<\/version>/.exec(block)?.[1];
    if (artifact && actual && actual !== expected.java) {
      mismatch(match.index, `io.teaql:${artifact}`, actual, expected.java);
    }
  }

  for (const match of source.matchAll(
    /^\s*(teaql-(?!tool-core\b)[a-z0-9-]+)\s*=\s*(?:"([^"]+)"|\{[^}\n]*\bversion\s*=\s*"([^"]+)")/gm,
  )) {
    const actual = match[2] ?? match[3];
    if (actual !== expected.rust) {
      mismatch(match.index, match[1], actual, expected.rust);
    }
  }

  const runtimePins = [
    ['go', /github\.com\/teaql\/teaql-golang(?:@|\s+)(v\d+\.\d+\.\d+(?:[-+][\w.-]+)?)/g],
    ['typescript', /@teaql\/teaql@(?:[~^])?(\d+\.\d+\.\d+(?:[-+][\w.-]+)?)/g],
    ['typescript', /"@teaql\/teaql"\s*:\s*"[~^]?(\d+\.\d+\.\d+(?:[-+][\w.-]+)?)"/g],
    ['python', /\bteaql(?:\[[^\]\n]+\])?\s*(?:==|~=)\s*(\d+\.\d+\.\d+(?:[-+][\w.-]+)?)/g],
    ['dotnet', /\bdotnet\s+add\s+[^\n]*?package\s+TeaQL\.Core\s+--version\s+(\d+\.\d+\.\d+(?:[-+][\w.-]+)?)/g],
  ];
  for (const [runtime, pattern] of runtimePins) {
    for (const match of source.matchAll(pattern)) {
      if (match[1] !== expected[runtime]) mismatch(match.index, runtime, match[1], expected[runtime]);
    }
  }
  for (const match of source.matchAll(/<Package(?:Reference|Version)\b[^>]*>/g)) {
    if (!/\b(?:Include|Update)="TeaQL\.Core"/.test(match[0])) continue;
    const version = /\bVersion="([^"$]+)"/.exec(match[0])?.[1];
    if (version && version !== expected.dotnet) mismatch(match.index, 'dotnet', version, expected.dotnet);
  }
  for (const match of source.matchAll(/\.package\s*\([\s\S]*?\)/g)) {
    if (!/github\.com\/teaql\/teaql-swift(?:\.git)?["']/.test(match[0])) continue;
    const version = /\b(?:from|exact)\s*:\s*"([^"]+)"/.exec(match[0])?.[1];
    if (version && version !== expected.swift) mismatch(match.index, 'swift', version, expected.swift);
  }

  return failures;
}
