import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const {loadSource} = createRequire(import.meta.url)('../plugins/examples-downloads/source.cjs');

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');

export function fingerprint(directory) {
  const files = {};
  function visit(root) {
    for (const entry of fs.readdirSync(root, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(root, entry.name);
      assert(!entry.isSymbolicLink(), `Symlink in consumer source: ${file}`);
      if (entry.isDirectory()) visit(file);
      else if (entry.isFile()) files[path.relative(directory, file)] = digest(fs.readFileSync(file));
    }
  }
  visit(directory);
  return files;
}

export function publishedPackages(graph) {
  const nodes = Object.values(graph.graph.nodes).filter(node => node.package_id);
  assert.equal(nodes.length, 2, 'Expected exactly TeaQL and SQLite published binaries');
  for (const node of nodes) {
    assert(['Download', 'Cache'].includes(node.binary), 'Consumer built a source substitute');
    assert.match(node.rrev ?? '', /^[a-f0-9]{32}$/);
    assert.match(node.prev ?? '', /^[a-f0-9]{32}$/);
  }
  assert(nodes.some(node => node.ref.startsWith('teaql-cpp/0.2.0#')));
  assert(nodes.some(node => node.ref.startsWith('sqlite3/3.53.2#')));
  return nodes.map(node => Object.fromEntries(['ref', 'rrev', 'package_id', 'prev', 'binary', 'remote', 'settings']
    .map(key => [key, node[key]])));
}

export function assertPinnedPackages(packages, expected) {
  assert.equal(packages.length, expected.length, 'Published dependency set changed');
  for (const pinned of expected) {
    const actual = packages.find(item => item.ref === pinned.ref);
    assert(actual, `Published recipe changed: ${pinned.ref}`);
    for (const key of ['rrev', 'package_id', 'prev']) {
      assert.equal(actual[key], pinned[key], `Published package ${key} changed: ${pinned.ref}`);
    }
    for (const [key, value] of Object.entries(pinned.settings ?? {})) {
      assert.equal(actual.settings?.[key], value, `Published profile ${key} changed: ${pinned.ref}`);
    }
  }
}

export async function runCppExamples({model, output, cache, fixtures = path.join(site, 'static/examples'),
  stage = 'all', keepBuild = false}) {
  assert(['school', 'order'].includes(model), 'Use School or Order');
  assert(['all', 'generate', 'build', 'verify'].includes(stage), 'Invalid stage');
  output = path.resolve(output);
  cache = path.resolve(cache);
  fixtures = path.resolve(fixtures);
  const application = path.join(fixtures, 'cpp', model);
  const work = path.join(cache, model);
  const workspace = path.join(work, 'workspace');
  const build = path.join(workspace, 'build');
  const conanHome = path.join(cache, 'conan-release');
  const database = path.join(output, `${model}.sqlite`);
  assert(output !== build && !output.startsWith(build + path.sep), 'Evidence/database output must be outside the disposable build tree');
  const cli = process.env.TEAQL_CLI || 'cargo-teaql';
  const endpoint = 'https://api.teaql.io/latest/';
  fs.mkdirSync(output, {recursive: true});
  fs.mkdirSync(work, {recursive: true});
  const commands = [];
  const runIdentity = Date.now();
  const receipt = {schemaVersion: 1, model, status: 'RUNNING', scope: 'C++ published-package Linux SQLite business consumer',
    runnerSha256: digest(fs.readFileSync(fileURLToPath(import.meta.url))),
    startedAt: new Date().toISOString(), output, cache, conanHome, database,
    modelSha256: digest(fs.readFileSync(path.join(application, 'model.xml'))),
    sourceSha256: digest(fs.readFileSync(path.join(application, 'main.cpp'))),
    checkerSha256: digest(fs.readFileSync(path.join(fixtures, 'cpp/check_database.py'))),
    commands, cleanup: []};
  const receiptFile = path.join(output, `cpp-${stage}-${runIdentity}.json`);
  const save = () => write(receiptFile, receipt);
  try {
    if (fixtures === path.join(site, 'static/examples')) {
      const source = loadSource(site);
      for (const relative of [`cpp/${model}/main.cpp`, `cpp/${model}/model.xml`, 'cpp/check_database.py', 'cpp/test_checker.py']) {
        const file = path.join(fixtures, relative);
        const record = source.files.get(`static/examples/${relative}`);
        assert(record && !fs.lstatSync(file).isSymbolicLink() && digest(fs.readFileSync(file)) === record.sha256,
          `Source differs from the immutable manifest: ${relative}`);
      }
      receipt.source = {kind: 'hydrated immutable manifest', repository: source.lock.repository,
        commit: source.lock.revision, manifestSha256: source.lock.manifestSha256};
    } else {
      receipt.source = {kind: 'explicit checkout',
        commit: execFileSync('git', ['-C', application, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(),
        dirty: Boolean(execFileSync('git', ['-C', application, 'status', '--porcelain'], {encoding: 'utf8'}).trim())};
    }
  } catch (error) {
    receipt.status = 'FAIL'; receipt.error = error.message; save(); throw error;
  }
  save();
  async function command(label, executable, args, cwd = site, extraEnv = {}) {
    const sequence = String(commands.length + 1).padStart(2, '0');
    const stdout = path.join(output, `${sequence}-${label}-${runIdentity}.stdout`);
    const stderr = path.join(output, `${sequence}-${label}-${runIdentity}.stderr`);
    const out = fs.openSync(stdout, 'w'), err = fs.openSync(stderr, 'w');
    const record = {label, executable, args, cwd, environment: extraEnv, startedAt: new Date().toISOString(), stdout, stderr};
    commands.push(record);
    save();
    const result = await new Promise(resolve => {
      const child = spawn(executable, args, {cwd, env: {...process.env, ...extraEnv},
        detached: true, stdio: ['ignore', out, err]});
      let killTimer;
      function signal(value) {
        if (child.pid) {
          try { process.kill(-child.pid, value); } catch (error) { if (error.code !== 'ESRCH') throw error; }
        }
      }
      const timeout = setTimeout(() => {
        record.timedOut = true;
        signal('SIGTERM');
        killTimer = setTimeout(() => signal('SIGKILL'), 5000);
      }, 20 * 60 * 1000);
      child.once('error', error => {record.spawnError = error.message;});
      child.once('close', (code, signal) => {
        clearTimeout(timeout); clearTimeout(killTimer);
        resolve({exitCode: code, signal});
      });
    });
    fs.closeSync(out); fs.closeSync(err);
    Object.assign(record, result, {finishedAt: new Date().toISOString()});
    save();
    assert.equal(result.exitCode, 0, `${label} failed; see ${stderr}`);
    return fs.readFileSync(stdout, 'utf8');
  }
  async function stamp() {
    if (process.env.TEAQL_SKILL_DIR) {
      await command('provenance', 'python3', [path.join(process.env.TEAQL_SKILL_DIR, 'scripts/model_provenance.py'),
        'stamp', '--input', path.join(work, 'models')]);
    }
  }
  const lockFile = path.join(work, '.cpp-runner.lock');
  const lock = fs.openSync(lockFile, 'wx');
  fs.writeSync(lock, `${process.pid}\n`);
  let cleanupRegistered = false;
  try {
    receipt.disk = fs.statfsSync(cache, {bigint: false});
    for (const [name, executable, args, expected] of [
      ['client', cli, ['--version'], /2\.0\.14\b/], ['compiler', 'clang++', ['--version'], /23\.1\.3\b/],
      ['cmake', 'cmake', ['--version'], /4\.4\.4\b/], ['ninja', 'ninja', ['--version'], /1\.13\.2\b/],
      ['conan', 'conan', ['--version'], /2\.35\.0\b/]]) {
      assert.match(await command(name, executable, args), expected, `Wrong ${name} toolchain`);
    }
    if (stage === 'all' || stage === 'generate') {
      assert(!fs.existsSync(workspace), `Generation needs a new consumer: ${workspace}`);
      fs.mkdirSync(path.join(work, 'models'), {recursive: true});
      fs.copyFileSync(path.join(application, 'model.xml'), path.join(work, 'models/main.xml'));
      await stamp();
      const evaluation = await command('evaluate', cli, ['--input', path.join(work, 'models'),
        '--endpoint-prefix', endpoint, 'evaluate']);
      assert.match(evaluation, /\*\*Errors\*\*: 0\b/, 'Model evaluation has errors or an unknown report shape');
      receipt.evaluatedModelSha256 = digest(fs.readFileSync(path.join(work, 'models/main.xml')));
      receipt.generator = await command('generator-version', cli, ['--endpoint-prefix', endpoint, 'version']);
      await stamp();
      await command('generate', cli, ['--input', path.join(work, 'models'), '--endpoint-prefix', endpoint,
        'cpp-app-console', '--output', workspace]);
      write(path.join(work, 'generated-files.json'), fingerprint(path.join(workspace, 'cpp_lib_core/lib')));
      const archive = path.join(workspace, 'domain.zip');
      receipt.archiveSha256 = digest(fs.readFileSync(archive));
      fs.unlinkSync(archive);
      receipt.cleanup.push({path: archive, reason: 'Archive identity retained; extracted source is available'});
      await command('markers', 'python3', ['tools/context_markers.py', '--check'], workspace);
    }
    if (stage === 'all' || stage === 'build') {
      fs.copyFileSync(path.join(application, 'main.cpp'), path.join(workspace, 'cpp_app_console/src/main.cpp'));
      const remotes = JSON.parse(await command('conan-remotes', 'conan', ['remote', 'list', '--format=json'], site,
        {CONAN_HOME: conanHome}));
      if (!remotes.some(remote => remote.name === 'teaql')) {
        await command('conan-add-remote', 'conan', ['remote', 'add', 'teaql',
          'https://nexus.teaql.io/repository/conan-hosted/conan'], site, {CONAN_HOME: conanHome});
      }
      const graph = JSON.parse(await command('conan-install', 'conan', ['install', '.', '-r', 'teaql', '--build=never',
        '-pr:h', 'profiles/linux-x86_64-clang23-debug', '-pr:b', 'profiles/linux-x86_64-clang23-debug',
        '-of', 'build/conan', '--format=json'], workspace, {CONAN_HOME: conanHome}));
      receipt.packages = publishedPackages(graph);
      assertPinnedPackages(receipt.packages,
        JSON.parse(fs.readFileSync(path.join(site, 'cpp-documentation-sources.lock.json'))).runtime.conanPackages);
      cleanupRegistered = true;
      await command('configure', 'cmake', ['-S', '.', '-B', 'build', '-G', 'Ninja',
        '-DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake', '-DCMAKE_BUILD_TYPE=Debug',
        '-DTEAQL_RUNTIME_MODE=release'], workspace);
      const selection = JSON.parse(fs.readFileSync(path.join(build, 'runtime_selection.json')));
      assert.equal(selection.mode, 'release');
      assert.equal(selection.runtime_version, '0.2.0');
      assert(!selection.source && !selection.commit, 'Source override in package consumer');
      assert(selection.package_directory.startsWith(conanHome + path.sep), 'Runtime package escaped the task-owned Conan cache');
      receipt.runtimeSelection = selection;
      await command('build', 'cmake', ['--build', 'build', '--parallel', '2'], workspace);
      await command('starter-smoke', 'ctest', ['--test-dir', 'build', '--output-on-failure', '--no-tests=error'], workspace);
      write(path.join(work, 'build-identity.json'), {sourceSha256: receipt.sourceSha256,
        executableSha256: digest(fs.readFileSync(path.join(build, 'cpp_app_console/teaql_console'))),
        packages: receipt.packages, runtimeSelection: receipt.runtimeSelection});
    }
    if (stage === 'all' || stage === 'verify') {
      assert(!fs.existsSync(database), `Do not overwrite a retained database: ${database}`);
      const executable = path.join(build, 'cpp_app_console/teaql_console');
      const built = JSON.parse(fs.readFileSync(path.join(work, 'build-identity.json')));
      assert.equal(built.sourceSha256, receipt.sourceSha256, 'Application source changed after compilation');
      assert.equal(built.executableSha256, digest(fs.readFileSync(executable)), 'Consumer executable changed after compilation');
      assert.equal(built.runtimeSelection.mode, 'release', 'Verification requires a published-package build');
      cleanupRegistered = true;
      receipt.packages = built.packages;
      assertPinnedPackages(receipt.packages,
        JSON.parse(fs.readFileSync(path.join(site, 'cpp-documentation-sources.lock.json'))).runtime.conanPackages);
      receipt.runtimeSelection = built.runtimeSelection;
      await command('seed', executable, ['seed', database], output);
      const checker = path.join(fixtures, 'cpp/check_database.py');
      const checkerArgs = ['--model', model, '--database', database, '--fixtures', fixtures];
      const before = await command('database-before', 'python3', [checker, ...checkerArgs]);
      const snapshot = path.join(output, 'database-before.json'); fs.writeFileSync(snapshot, before);
      await command('readback', executable, ['readback', database], output);
      const after = await command('database-after', 'python3', ['-O', checker, ...checkerArgs, '--compare', snapshot]);
      assert.deepEqual(JSON.parse(before), JSON.parse(after));
      receipt.database = JSON.parse(after);
      for (const optimized of [false, true]) {
        await command(optimized ? 'corruption-optimized' : 'corruption', 'python3',
          [...(optimized ? ['-O'] : []), path.join(fixtures, 'cpp/test_checker.py'), ...checkerArgs]);
      }
    }
    assert.deepEqual(fingerprint(path.join(workspace, 'cpp_lib_core/lib')),
      JSON.parse(fs.readFileSync(path.join(work, 'generated-files.json'))), 'Generated implementation changed');
    receipt.status = stage === 'all' || stage === 'verify' ? 'PASS' : 'STAGE_PASS';
  } catch (error) {
    receipt.status = 'FAIL'; receipt.error = error.message;
    throw error;
  } finally {
    if (cleanupRegistered && !keepBuild && (stage === 'all' || stage === 'verify') && fs.existsSync(build)) {
      // All spawned children have emitted close before this path runs. Only the
      // registered consumer build tree is disposable; databases/source/cache stay.
      fs.rmSync(build, {recursive: true});
      receipt.cleanup.push({path: build, reason: 'Task-owned consumer build reclaimed after child exit'});
    }
    receipt.finishedAt = new Date().toISOString(); save();
    fs.closeSync(lock); fs.unlinkSync(lockFile);
  }
  return receipt;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log('Usage: node scripts/cpp-examples.mjs --model school|order --output NEW_EVIDENCE_DIR --cache-dir STABLE_CACHE [--fixtures EXAMPLES_ROOT] [--stage all|generate|build|verify] [--keep-build]');
  } else {
    const options = {};
    for (let index = 0; index < args.length; index++) {
      const key = args[index];
      if (key === '--keep-build') {options.keepBuild = true; continue;}
      assert(['--model', '--output', '--cache-dir', '--fixtures', '--stage'].includes(key) && args[index + 1], `Invalid option ${key}`);
      options[{'--cache-dir': 'cache'}[key] || key.slice(2)] = args[++index];
    }
    assert(options.model && options.output && options.cache, 'Model, output and cache-dir are required');
    console.log(JSON.stringify(await runCppExamples(options), null, 2));
  }
}
