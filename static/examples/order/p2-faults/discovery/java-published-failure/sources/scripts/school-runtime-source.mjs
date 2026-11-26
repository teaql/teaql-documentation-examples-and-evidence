import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

// Fingerprint source bytes without loading generated APIs into agent context.
export function sourceFingerprint(root, files) {
  const hash = createHash('sha256');
  for (const file of [...new Set(files)].sort()) {
    const absolute = path.join(root, file);
    hash.update(file + '\0');
    if (!fs.existsSync(absolute)) hash.update('<deleted>');
    else if (fs.lstatSync(absolute).isSymbolicLink()) hash.update(fs.readlinkSync(absolute));
    else hash.update(createHash('sha256').update(fs.readFileSync(absolute)).digest());
  }
  return hash.digest('hex');
}

export function assertGoResolution(source, resolution) {
  assert.equal(resolution.Path, 'github.com/teaql/teaql-golang');
  if (source.kind === 'workspace') {
    assert.match(source.commit, /^[0-9a-f]{40}$/);
    assert.match(source.sourceSha256, /^[0-9a-f]{64}$/);
    assert.equal(typeof source.dirty, 'boolean');
    assert.equal(resolution.Main, true, 'Go runtime must be a workspace main module');
    assert.equal(fs.realpathSync(resolution.Dir), fs.realpathSync(source.path), 'Go resolved another runtime checkout');
    assert.equal(resolution.Replace, undefined, 'Unexpected additional runtime replacement');
  } else {
    assert.equal(source.kind, 'release');
    assert.equal(resolution.Main, undefined, 'Release verification cannot use a workspace runtime');
    assert.equal(resolution.Replace, undefined, 'Release verification cannot use a replaced runtime');
    assert.match(resolution.Version, /^v\d+\.\d+\.\d+/);
  }
}

export function assertSameRuntimeSource(built, current) {
  assert.deepEqual(current, built, 'Runtime source changed since build; rebuild before verification');
}

export function assertTypeScriptResolution(source, resolution, expected) {
  assert.equal(resolution.name, '@teaql/teaql');
  assert.equal(resolution.version, expected.version, 'TypeScript resolved another runtime version');
  assert.equal(fs.realpathSync(resolution.root), fs.realpathSync(expected.root), 'TypeScript resolved another runtime package');
  assert.match(resolution.packageSha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(Object.keys(resolution.entries).sort(), ['teaql-ts', 'teaql-ts/sql/core', 'teaql-ts/sql/sqlite']);
  for (const entry of Object.values(resolution.entries)) {
    const relative = path.relative(fs.realpathSync(resolution.root), fs.realpathSync(entry));
    assert(relative && !relative.startsWith('..') && !path.isAbsolute(relative), 'Runtime entry escaped the installed package');
  }
  if (source.kind === 'workspace') {
    assert.match(source.commit, /^[0-9a-f]{40}$/);
    assert.match(source.sourceSha256, /^[0-9a-f]{64}$/);
    assert.equal(typeof source.dirty, 'boolean');
    assert.match(expected.packageSha256 || '', /^[0-9a-f]{64}$/);
    assert.equal(resolution.packageSha256, expected.packageSha256, 'Installed runtime differs from the workspace package');
  } else {
    assert.equal(source.kind, 'release');
    assert.match(expected.resolved || '', /^https:\/\/registry\.npmjs\.org\//, 'Published runtime must resolve from the npm registry lock');
  }
}

export function typeScriptPackageFingerprint(root) {
  const files = ['package.json'];
  const visit = directory => {
    for (const entry of fs.readdirSync(path.join(root, directory), {withFileTypes: true})) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(file);
      else files.push(file);
    }
  };
  visit('dist');
  return sourceFingerprint(root, files);
}

export function qualification(source) {
  assert(['release', 'workspace'].includes(source.kind));
  return source.kind === 'workspace' ? 'workspace-pending-release' : 'published-runtime';
}
