import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
export async function prepareExtraRuntime({language, source, dir, app, env, run, python, dotnet}) {
  const work = fs.mkdtempSync(path.join(dir, 'runtime-workspace-'));
  if (language === 'rust') {
    const crates = ['teaql-core', 'teaql-sql', 'teaql-data-service', 'teaql-runtime', 'teaql-provider-sqlite', 'teaql-macros'];
    const config = path.join(work, 'cargo.toml');
    fs.writeFileSync(config, '[patch.crates-io]\n' + crates.map(name => `${name} = { path = ${JSON.stringify(path.join(source.path, name))} }`).join('\n') + '\n');
    await run('build', 'cargo', ['--config', config, 'build']);
    const output = await run('runtime-resolution', 'cargo', ['--config', config, 'metadata', '--format-version', '1', '--quiet']);
    const metadata = JSON.parse(output.split('\n').find(line => line.startsWith('{')));
    const resolved = metadata.packages.filter(p => crates.includes(p.name)).map(p => ({name: p.name, version: p.version, source: p.source, manifest: p.manifest_path}));
    assert.equal(resolved.length, crates.length);
    for (const p of resolved) {
      assert.equal(p.source, null, `Rust still resolves a release crate: ${p.name}`);
      assert.equal(fs.realpathSync(p.manifest), fs.realpathSync(path.join(source.path, p.name, 'Cargo.toml')));
    }
    return {kind: 'cargo-workspace', config, resolved};
  }
  if (language === 'python') {
    const exe = path.join(app, '.venv/bin/python');
    await run('runtime-wheel-tools', exe, ['-m', 'pip', 'install', 'setuptools', 'wheel']);
    await run('runtime-wheel', exe, ['-m', 'pip', 'wheel', '--no-deps', '--no-build-isolation', '--wheel-dir', work, source.path]);
    const archive = path.join(work, fs.readdirSync(work).find(f => f.endsWith('.whl')));
    await run('runtime-install', exe, ['-m', 'pip', 'install', '--no-deps', '--force-reinstall', archive]);
    return {kind: 'python-wheel', archive, archiveSha256: sha(archive)};
  }
  const feed = path.join(work, 'feed'); fs.mkdirSync(feed);
  // An isolated package cache prevents a release package with the same version
  // from satisfying this explicitly requested workspace verification.
  env.NUGET_PACKAGES = path.join(work, 'nuget');
  const packages = ['TeaQL.Core', 'TeaQL.DataService', 'TeaQL.Sql', 'TeaQL.Runtime', 'TeaQL.Provider.Sqlite'];
  for (const name of packages) await run('runtime-pack-' + name, dotnet,
    ['pack', path.join(source.path, 'src', name, name + '.csproj'), '-o', feed, '-p:UseSharedCompilation=false']);
  await run('build', dotnet, ['build', '-p:UseSharedCompilation=false', '--source', feed, '--source', 'https://api.nuget.org/v3/index.json']);
  return {kind: 'nuget-workspace', archives: fs.readdirSync(feed).filter(f => f.endsWith('.nupkg')).sort().map(f => ({archive: path.join(feed, f), archiveSha256: sha(path.join(feed, f))}))};
}
export async function verifyExtraRuntime({language, metadata, app, dir, command, python, site}) {
  if (language === 'rust') {
    const binaries = fs.readdirSync(path.join(dir, 'target/debug')).filter(f => !f.includes('.') && fs.statSync(path.join(dir, 'target/debug', f)).isFile());
    assert(binaries.length > 0, 'Rust binary missing');
    return {resolved: metadata.resolved, binaries: Object.fromEntries(binaries.map(f => [f, sha(path.join(dir, 'target/debug', f))]))};
  }
  for (const item of metadata.archives || [metadata]) assert.equal(sha(item.archive), item.archiveSha256, 'Runtime archive changed');
  const exe = language === 'python' ? path.join(app, '.venv/bin/python') : python;
  return JSON.parse(await command(language + '-runtime-artifact-check', exe, [path.join(site, 'scripts/school-runtime-archive.py'), language, app,
    ...((metadata.archives || [metadata]).map(a => a.archive))]));
}
