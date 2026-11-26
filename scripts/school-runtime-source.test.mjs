import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {sourceFingerprint, assertGoResolution, assertSameRuntimeSource, qualification,
  assertTypeScriptResolution, typeScriptPackageFingerprint} from './school-runtime-source.mjs';

const modulePath = 'github.com/teaql/teaql-golang';
function checkout(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'school-runtime-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  fs.writeFileSync(path.join(root, 'runtime.go'), 'package runtime\n');
  return {kind: 'workspace', path: root, commit: 'a'.repeat(40), dirty: false,
    sourceSha256: sourceFingerprint(root, ['runtime.go'])};
}

test('workspace PASS requires the actual selected main module', t => {
  const source = checkout(t);
  const resolved = {Path: modulePath, Main: true, Dir: source.path};
  assertGoResolution(source, resolved);
  assert.equal(qualification(source), 'workspace-pending-release');
  assert.throws(() => assertGoResolution(source, {...resolved, Main: undefined}));
  assert.throws(() => assertGoResolution(source, {...resolved, Dir: checkout(t).path}));
  assert.throws(() => assertGoResolution(source, {...resolved, Replace: {Dir: '/other'}}));
  assert.throws(() => assertGoResolution(source, {...resolved, Path: 'another/runtime'}));
});

test('a release receipt cannot accept a workspace or replaced module', t => {
  const source = checkout(t);
  const resolved = {Path: modulePath, Version: 'v0.3.1'};
  assertGoResolution({kind: 'release'}, resolved);
  assert.equal(qualification({kind: 'release'}), 'published-runtime');
  assert.throws(() => assertGoResolution({kind: 'release'}, {...resolved, Main: true, Dir: source.path}));
  assert.throws(() => assertGoResolution({kind: 'release'}, {...resolved, Replace: {Dir: source.path}}));
});

test('workspace evidence must identify a commit and source bytes', t => {
  const source = checkout(t);
  const resolved = {Path: modulePath, Main: true, Dir: source.path};
  for (const change of [{commit: 'main'}, {sourceSha256: ''}, {dirty: undefined}])
    assert.throws(() => assertGoResolution({...source, ...change}, resolved));
});

test('source changes after compilation invalidate verification', t => {
  const source = checkout(t);
  assertSameRuntimeSource(source, {...source});
  fs.writeFileSync(path.join(source.path, 'runtime.go'), 'package runtime // changed\n');
  const changedHash = sourceFingerprint(source.path, ['runtime.go']);
  assert.notEqual(changedHash, source.sourceSha256);
  for (const change of [{sourceSha256: changedHash}, {commit: 'b'.repeat(40)}, {dirty: true}, {kind: 'release'}])
    assert.throws(() => assertSameRuntimeSource(source, {...source, ...change}));
});

test('fingerprint detects new and deleted files independent of list order', t => {
  const source = checkout(t);
  fs.writeFileSync(path.join(source.path, 'extra.go'), 'package runtime\n');
  const before = sourceFingerprint(source.path, ['runtime.go', 'extra.go']);
  assert.notEqual(before, source.sourceSha256);
  assert.equal(before, sourceFingerprint(source.path, ['extra.go', 'runtime.go', 'extra.go']));
  fs.unlinkSync(path.join(source.path, 'runtime.go'));
  assert.notEqual(before, sourceFingerprint(source.path, ['runtime.go', 'extra.go']));
});

function typescriptPackage(t) {
  const source = checkout(t), root = path.join(source.path, 'package');
  fs.mkdirSync(path.join(root, 'dist'), {recursive: true});
  fs.writeFileSync(path.join(root, 'package.json'), '{"name":"@teaql/teaql","version":"0.3.1"}');
  fs.writeFileSync(path.join(root, 'dist/index.js'), 'module.exports = {};');
  const resolved = {name: '@teaql/teaql', version: '0.3.1', root,
    entries: Object.fromEntries(['teaql-ts', 'teaql-ts/sql/core', 'teaql-ts/sql/sqlite'].map(name => [name, path.join(root, 'dist/index.js')])),
    packageSha256: typeScriptPackageFingerprint(root)};
  const expected = {root, version: '0.3.1', packageSha256: resolved.packageSha256,
    resolved: 'https://registry.npmjs.org/@teaql/teaql/-/teaql-0.3.1.tgz'};
  return {source, root, resolved, expected};
}

test('TypeScript workspace requires matching installed package bytes and real resolution', t => {
  const {source, root, resolved, expected} = typescriptPackage(t);
  assertTypeScriptResolution(source, resolved, expected);
  assert.throws(() => assertTypeScriptResolution(source, {...resolved, version: '0.3.2'}, expected));
  assert.throws(() => assertTypeScriptResolution(source, {...resolved, root: source.path}, expected));
  assert.throws(() => assertTypeScriptResolution(source, {...resolved, packageSha256: 'b'.repeat(64)}, expected));
  assert.throws(() => assertTypeScriptResolution(source, {...resolved, entries: {}}, expected));
  assert.throws(() => assertTypeScriptResolution(source, {...resolved, entries: {...resolved.entries, 'teaql-ts': path.join(source.path, 'runtime.go')}}, expected));
  assert.throws(() => assertTypeScriptResolution({...source, commit: 'main'}, resolved, expected));
  assert.throws(() => assertTypeScriptResolution(source, resolved, {...expected, packageSha256: undefined}));
  fs.appendFileSync(path.join(root, 'dist/index.js'), '\n// changed after build');
  assert.throws(() => assertTypeScriptResolution(source,
    {...resolved, packageSha256: typeScriptPackageFingerprint(root)}, expected));
});

test('TypeScript published resolution rejects a local tarball lock', t => {
  const {resolved, expected} = typescriptPackage(t);
  assertTypeScriptResolution({kind: 'release'}, resolved, expected);
  assert.throws(() => assertTypeScriptResolution({kind: 'release'}, resolved, {...expected, resolved: 'file:/runtime.tgz'}));
});
