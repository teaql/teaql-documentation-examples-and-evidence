import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn, execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {fingerprint, publishedPackages, assertPinnedPackages} from './cpp-examples.mjs';

const site = path.resolve(import.meta.dirname, '..');
const sha = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const scenarios = {
  school: {model: 'school/model.xml', cmake: 'school/oracle.cmake', target: 'teaql_school_oracle',
    entities: ['school', 'school_type', 'platform'], fields: ['school.id', 'school.name', 'school.active', 'school.platform', 'school.version', 'school.address', 'school.school_type', 'school.student_capacity']},
  order: {model: 'order/model.xml', cmake: 'order/queries/queries.cmake', target: 'teaql_order_queries',
    entities: ['commerce_platform', 'customer_order', 'order_item'], fields: ['customer_order.id', 'customer_order.order_status', 'customer_order.total_minor', 'customer_order.buyer_reference', 'order_item.customer_order']},
  isolation: {model: 'order/isolation/model.xml', cmake: 'order/isolation/isolation.cmake', target: 'teaql_order_isolation',
    entities: ['commerce_platform', 'customer_order', 'order_item'], fields: ['commerce_platform.tenant_key', 'customer_order.commerce_platform', 'customer_order.buyer_reference', 'order_item.customer_order']},
};

// Qualification of an observed release defect is deliberately separate from
// the unchanged business verifier's FAIL. Any missing or additional failure is
// a CI regression, including an unexpected apparent fix requiring a new pin.
export function classifyNativeResult(scenario, runtime, exitCode, result, failedCases) {
  assert(scenarios[scenario] && ['public', 'source'].includes(runtime));
  assert.equal(result.error, undefined, 'Business verifier aborted after recording cases');
  const total = {school: 34, order: 27, isolation: 46}[scenario];
  const expectedFailures = runtime === 'source' ? [] : {
    school: ['continuous-cache-miss'], order: ['missing-cursor'],
    isolation: ['authorized-item-write', 'authorized-note-write'],
  }[scenario];
  assert.equal(result.total, total, 'Incomplete business catalog');
  assert.equal(result.passed, total - expectedFailures.length, 'Business result changed');
  assert.equal(result.status, expectedFailures.length ? 'FAIL' : 'PASS');
  assert.equal(exitCode, expectedFailures.length ? 1 : 0, 'Business verifier exit code changed');
  assert.deepEqual([...failedCases].sort(), [...expectedFailures].sort(), 'Unexpected business failures');
  return {contractStatus: result.status, passed: result.passed, total, failedCases,
    qualification: expectedFailures.length ? 'EXPECTED_PUBLIC_FAILURE' : 'SOURCE_CONTRACT_PASS'};
}

export async function requireKnownPublicDefect(scenario, rows, orderSnapshot) {
  const failed = rows.filter(row => row.status === 'FAIL');
  if (scenario === 'school') {
    assert.equal(failed.length, 1);
    const row = failed[0];
    assert.equal(row.case, 'continuous-cache-miss');
    assert.deepEqual(row.differences, ['$.plans[0]']);
    assert.equal(row.actual.plans[0], 'OFFSET_FALLBACK:FIRST_PAGE');
    assert.equal(row.expected.plans[0], 'OFFSET_FALLBACK:CACHE_MISS');
    const corrected = structuredClone(row.actual); corrected.plans[0] = row.expected.plans[0];
    assert.deepEqual(corrected, row.expected, 'A different School business defect appeared');
  } else if (scenario === 'order') {
    assert.equal(failed.length, 1);
    assert.equal(failed[0].id, 'missing-cursor');
    assert.equal(failed[0].errors.length, 1);
    assert.match(failed[0].errors[0], /^original-contract:/);
    assert(failed[0].errors[0].includes('OFFSET_FALLBACK:FIRST_PAGE') && failed[0].errors[0].includes('OFFSET_FALLBACK:CACHE_MISS'));
    const {checkExport, exportSteps} = await import('./order-pages.mjs');
    const corrected = structuredClone(failed[0].result);
    assert.equal(corrected.pages[0].plan, 'OFFSET_FALLBACK:FIRST_PAGE');
    corrected.pages[0].plan = 'OFFSET_FALLBACK:CACHE_MISS';
    // Recheck every row/count/remaining plan using the original oracle on a
    // separate diagnostic copy. The original public result stays FAIL.
    checkExport(corrected, orderSnapshot, exportSteps.find(step => step.id === 'missing-cursor'));
  } else {
    assert.equal(scenario, 'isolation'); assert.equal(failed.length, 2);
    for (const row of failed) {
      assert.equal(row.errors.length, 1, 'Additional isolation failure');
      const message = {'authorized-note-write': 'strict-native-SQL-context-audit: Trusted root and buyer must reach every Order read, including authoritative preloads:',
        'authorized-item-write': 'strict-native-SQL-context-audit: Exactly one native write guard'}[row.id];
      assert(message && row.errors[0].startsWith(message), 'Different isolation failure');
      assert.deepEqual(row.result, {code: 'OK', changed: true});
    }
  }
}

export async function runNativeSuite({scenario, runtime, output, cache, runtimeSource}) {
  assert(scenarios[scenario], 'Use --scenario school|order|isolation');
  assert(['public', 'source'].includes(runtime), 'Use --runtime public|source');
  assert(runtime === 'source' || !runtimeSource, 'Public consumer cannot accept a source runtime');
  assert(process.env.TEAQL_SKILL_DIR, 'Set TEAQL_SKILL_DIR to the pinned Agent Kit skill');
  output = path.resolve(output); cache = path.resolve(cache);
  assert(!fs.existsSync(output), 'Never overwrite retained evidence');
  assert(!fs.existsSync(cache), 'Use a fresh task-owned consumer/cache directory');
  assert(output !== cache && !output.startsWith(cache + path.sep), 'Evidence must be outside the disposable consumer');
  fs.mkdirSync(output, {recursive: true}); fs.mkdirSync(cache, {recursive: true});
  const workspace = path.join(cache, 'workspace'), build = path.join(workspace, 'build');
  const nativeBuild = path.join(cache, 'runtime-build'), install = path.join(cache, 'runtime-install');
  const conanHome = path.join(cache, 'conan-release'), modelDir = path.join(cache, 'models');
  const lock = read(path.join(site, 'cpp-documentation-sources.lock.json'));
  const spec = scenarios[scenario], cpp = path.join(site, 'static/examples/cpp');
  const receipt = {schemaVersion: 1, status: 'RUNNING', scenario, runtime,
    scope: 'Linux x86_64 header consumer, SQLite, Debug ABI; no module/MIPS/other-provider qualification',
    startedAt: new Date().toISOString(), host: {platform: os.platform(), arch: os.arch(), release: os.release()},
    siteCommit: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: site, encoding: 'utf8'}).trim(),
    siteDirty: Boolean(execFileSync('git', ['status', '--porcelain'], {cwd: site, encoding: 'utf8'}).trim()),
    runnerSha256: sha(fileURLToPath(import.meta.url)), sourceLockSha256: sha(path.join(site, 'cpp-documentation-sources.lock.json')),
    exampleSource: read(path.join(site, 'examples-source.lock.json')), output, cache,
    model: {source: spec.model, sourceSha256: sha(path.join(cpp, spec.model))}, commands: [],
    cleanup: [{path: build, status: 'REGISTERED'}, {path: nativeBuild, status: 'REGISTERED'}, {path: install, status: 'REGISTERED'}]};
  const save = () => write(path.join(output, 'native-suite.json'), receipt);
  fs.copyFileSync(fileURLToPath(import.meta.url), path.join(output, 'runner.mjs'));
  fs.copyFileSync(path.join(site, 'scripts/cpp-examples.mjs'), path.join(output, 'cpp-examples.mjs'));
  fs.copyFileSync(path.join(site, 'cpp-documentation-sources.lock.json'), path.join(output, 'sources.lock.json'));
  save();
  async function command(label, executable, args, {cwd = site, env = {}, allowFailure = false} = {}) {
    const number = String(receipt.commands.length + 1).padStart(3, '0');
    const stdout = path.join(output, `${number}-${label}.stdout`), stderr = path.join(output, `${number}-${label}.stderr`);
    const out = fs.openSync(stdout, 'wx'), err = fs.openSync(stderr, 'wx');
    const record = {label, executable, args, cwd, environment: env, stdout: path.basename(stdout), stderr: path.basename(stderr), startedAt: new Date().toISOString()};
    receipt.commands.push(record); save();
    await new Promise(resolve => {
      const child = spawn(executable, args, {cwd, env: {...process.env, ...env}, detached: true, stdio: ['ignore', out, err]});
      const signal = value => {if (child.pid) {try {process.kill(-child.pid, value);} catch (error) {if (error.code !== 'ESRCH') throw error;}}};
      let force;
      const timer = setTimeout(() => {record.timedOut = true; signal('SIGTERM'); force = setTimeout(() => signal('SIGKILL'), 5000);}, 20 * 60 * 1000);
      child.once('error', error => {record.spawnError = error.message;});
      child.once('close', (exitCode, signal) => {clearTimeout(timer); clearTimeout(force); Object.assign(record, {exitCode, signal}); resolve();});
    });
    fs.closeSync(out); fs.closeSync(err);
    Object.assign(record, {finishedAt: new Date().toISOString(), stdoutSha256: sha(stdout), stderrSha256: sha(stderr)}); save();
    assert(!record.timedOut && !record.spawnError && record.signal === null, `Incomplete command ${label}`);
    if (!allowFailure) assert.equal(record.exitCode, 0, `${label} failed; retained ${stderr}`);
    return {exitCode: record.exitCode, text: fs.readFileSync(stdout, 'utf8')};
  }
  const cli = process.env.TEAQL_CLI || 'cargo-teaql';
  const stamp = () => command('provenance', 'python3', [path.join(process.env.TEAQL_SKILL_DIR, 'scripts/model_provenance.py'), 'stamp', '--input', modelDir]);
  async function modelCommand(label, action, ...args) {
    await stamp(); return command(label, cli, ['--input', modelDir, '--endpoint-prefix', lock.generator.endpoint, action, ...args]);
  }
  try {
    await command('immutable-inputs', process.execPath, ['scripts/examples-source.mjs', 'verify']);
    receipt.agentKitCommit = (await command('agent-kit-commit', 'git', ['-C', process.env.TEAQL_SKILL_DIR, 'rev-parse', 'HEAD'])).text.trim();
    assert.equal(receipt.agentKitCommit, lock.agentKit.commit, 'Wrong Agent Kit revision');
    assert.equal((await command('agent-kit-clean', 'git', ['-C', process.env.TEAQL_SKILL_DIR, 'status', '--porcelain'])).text.trim(), '', 'Agent Kit is dirty');
    receipt.disk = {path: cache, ...fs.statfsSync(cache)}; save();
    assert(receipt.disk.bavail * receipt.disk.bsize >= 4 * 1024 ** 3, 'Consumer requires at least 4 GiB free after toolchain installation');
    for (const [label, executable, args, version] of [
      ['client', cli, ['--version'], '2.0.14'], ['compiler', 'clang++', ['--version'], '23.1.3'],
      ['gcc', 'g++', ['--version'], '16.2.0'], ['cmake', 'cmake', ['--version'], '4.4.4'],
      ['ninja', 'ninja', ['--version'], '1.13.2'], ['conan', 'conan', ['--version'], '2.35.0']]) {
      assert((await command(label, executable, args)).text.includes(version), `Wrong ${label} version`);
    }
    await command('host', 'uname', ['-a']);
    await command('oracle-version', 'python3', ['-c', 'import sys,sqlite3;print(sys.version);print(sqlite3.sqlite_version)']);
    fs.mkdirSync(modelDir); fs.copyFileSync(path.join(cpp, spec.model), path.join(modelDir, 'main.xml'));
    const evaluation = (await modelCommand('evaluate', 'evaluate')).text;
    assert.match(evaluation, /\*\*Errors\*\*: 0\b/, 'Model evaluation failed');
    receipt.model.evaluatedSha256 = sha(path.join(modelDir, 'main.xml'));
    const version = (await command('generator-version', cli, ['--endpoint-prefix', lock.generator.endpoint, 'version'])).text;
    assert(version.includes(lock.generator.build), 'Public generator changed; refresh authority before qualification');
    receipt.generator = {build: lock.generator.build, endpoint: lock.generator.endpoint}; save();
    await modelCommand('generate', 'cpp-app-console', '--output', workspace);
    receipt.sdkBefore = fingerprint(path.join(workspace, 'cpp_lib_core/lib')); save();
    const archive = path.join(workspace, 'domain.zip'); receipt.archiveSha256 = sha(archive); fs.unlinkSync(archive);
    receipt.cleanup.push({path: archive, status: 'REMOVED', reason: 'Extracted SDK retained with archive hash'});
    await command('markers', 'python3', ['tools/context_markers.py', '--check'], {cwd: workspace});
    for (const entity of spec.entities) for (const action of ['query', 'write', 'expression']) {
      await modelCommand(`assist-${action}-${entity}`, `cpp-assist-${action}/${entity}`);
    }
    for (const field of spec.fields) await modelCommand(`assist-field-${field}`, `cpp-assist-query/${field}`);
    await command('conan-remote', 'conan', ['remote', 'add', 'teaql', 'https://nexus.teaql.io/repository/conan-hosted/conan'], {env: {CONAN_HOME: conanHome}});
    const graph = JSON.parse((await command('conan-install', 'conan', ['install', '.', '-r', 'teaql', '--build=never',
      '-pr:h', 'profiles/linux-x86_64-clang23-debug', '-pr:b', 'profiles/linux-x86_64-clang23-debug', '-of', 'build/conan', '--format=json'],
    {cwd: workspace, env: {CONAN_HOME: conanHome}})).text);
    receipt.packages = publishedPackages(graph); assertPinnedPackages(receipt.packages, lock.runtime.conanPackages); save();
    const configure = ['-S', workspace, '-B', build, '-G', 'Ninja', '-DCMAKE_BUILD_TYPE=Debug', '-DTEAQL_RUNTIME_MODE=release'];
    if (runtime === 'public') configure.push('-DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake');
    else {
      assert(runtimeSource, '--runtime-source is required for the source consumer'); runtimeSource = fs.realpathSync(runtimeSource);
      const commit = (await command('runtime-commit', 'git', ['-C', runtimeSource, 'rev-parse', 'HEAD'])).text.trim();
      assert.equal(commit, lock.runtime.taskQualifiedMutationGuardCorrection.commit);
      assert.equal((await command('runtime-clean', 'git', ['-C', runtimeSource, 'status', '--porcelain'])).text.trim(), '', 'Source runtime is dirty');
      receipt.runtimeSource = {commit, repository: lock.runtime.repository, publishedPackage: false};
      const sqlite = lock.runtime.conanPackages.find(p => p.ref.startsWith('sqlite3/'));
      const reference = `${sqlite.ref}:${sqlite.package_id}#${sqlite.prev}`;
      const sqlitePath = (await command('sqlite-package', 'conan', ['cache', 'path', reference], {env: {CONAN_HOME: conanHome}})).text.trim();
      const sqliteArgs = [`-DSQLite3_INCLUDE_DIR=${sqlitePath}/include`, `-DSQLite3_LIBRARY=${sqlitePath}/lib/libsqlite3.a`];
      await command('runtime-configure', 'cmake', ['-S', runtimeSource, '-B', nativeBuild, '-G', 'Ninja', '-DCMAKE_BUILD_TYPE=Debug',
        '-DBUILD_TESTING=OFF', '-DTEAQL_BUILD_EXAMPLES=OFF', '-DTEAQL_ENABLE_MODULES=OFF', `-DCMAKE_INSTALL_PREFIX=${install}`, ...sqliteArgs]);
      await command('runtime-install', 'cmake', ['--build', nativeBuild, '--target', 'install', '-j', '2']);
      configure.push(`-Dteaql_cpp_DIR=${install}/lib/cmake/teaql_cpp`, ...sqliteArgs);
    }
    if (scenario !== 'isolation') fs.copyFileSync(path.join(cpp, scenario, 'main.cpp'), path.join(workspace, 'cpp_app_console/src/main.cpp'));
    fs.appendFileSync(path.join(workspace, 'cpp_app_console/CMakeLists.txt'), `\ninclude("${path.join(cpp, spec.cmake)}")\n`);
    await command('configure', 'cmake', configure);
    receipt.runtimeSelection = read(path.join(build, 'runtime_selection.json'));
    assert.equal(receipt.runtimeSelection.mode, 'release'); assert.equal(receipt.runtimeSelection.runtime_version, '0.2.0');
    const expectedPrefix = runtime === 'public' ? conanHome : install;
    assert(receipt.runtimeSelection.package_directory.startsWith(expectedPrefix + path.sep), 'Runtime escaped its declared package prefix');
    assert(!receipt.runtimeSelection.source && !receipt.runtimeSelection.commit, 'Unexpected workspace override'); save();
    const packageRoot = path.resolve(receipt.runtimeSelection.package_directory, '../../..');
    assert(fs.existsSync(path.join(packageRoot, 'lib/libteaql_runtime.a')), 'Missing actual installed native runtime');
    receipt.runtimeFilesSha256 = fingerprint(packageRoot); save();
    await command('build', 'cmake', ['--build', build, '--parallel', '2']);
    await command('starter-smoke', 'ctest', ['--test-dir', build, '--output-on-failure', '--no-tests=error']);
    if (scenario !== 'isolation') {
      const basic = path.join(build, 'cpp_app_console/teaql_console'), database = path.join(output, `${scenario}.sqlite`);
      await command('basic-seed', basic, ['seed', database], {cwd: output});
      const checker = ['--model', scenario, '--database', database, '--fixtures', path.join(site, 'static/examples')];
      const before = (await command('basic-sql-before', 'python3', [path.join(cpp, 'check_database.py'), ...checker])).text;
      fs.writeFileSync(path.join(output, 'basic-before.json'), before);
      await command('basic-readback', basic, ['readback', database], {cwd: output});
      const after = (await command('basic-sql-after', 'python3', ['-O', path.join(cpp, 'check_database.py'), ...checker, '--compare', path.join(output, 'basic-before.json')])).text;
      assert.deepEqual(JSON.parse(after), JSON.parse(before));
      for (const mode of [[], ['-O']]) await command('basic-corruption' + mode.join(''), 'python3', [...mode, path.join(cpp, 'test_checker.py'), ...checker]);
      receipt.basicBusiness = {status: 'PASS', binarySha256: sha(basic)};
    }
    const binary = path.join(build, 'cpp_app_console', spec.target), business = path.join(output, 'business');
    receipt.binarySha256 = sha(binary); save();
    const args = scenario === 'school' ? ['python3', [path.join(site, 'scripts/cpp-school-oracle.py'), '--binary', binary, '--output', business, '--fixtures', path.join(site, 'static/examples/school/advanced')]]
      : ['node', [path.join(cpp, scenario === 'order' ? 'order/queries/verify.mjs' : 'order/isolation/verify.mjs'), binary, business, ...(scenario === 'isolation' ? [path.join(build, 'runtime_selection.json')] : [])]];
    const result = await command('business-verifier', args[0], args[1], {allowFailure: true});
    const raw = read(path.join(business, scenario === 'school' ? 'execution.json' : 'receipt.json'));
    const rows = scenario === 'school' ? fs.readdirSync(business).filter(f => f.endsWith('.cases.json')).flatMap(f => read(path.join(business, f)).cases)
      : scenario === 'order' ? raw.suites.flatMap(s => s.steps) : raw.steps;
    const failed = rows.filter(r => r.status === 'FAIL').map(r => r.id ?? r.case);
    if (runtime === 'public') await requireKnownPublicDefect(scenario, rows, raw.suites?.find(s => s.suite === 'pages')?.seedSnapshot);
    receipt.business = classifyNativeResult(scenario, runtime, result.exitCode,
      {status: raw.status, error: raw.error, passed: raw.passedCases ?? rows.filter(r => r.status === 'PASS').length, total: raw.totalCases ?? rows.length}, failed);
    if (scenario === 'isolation') {
      await command('isolation-extra', 'python3', [path.join(cpp, 'order/isolation/verify_extra.py'), binary, path.join(business, 'seed.sqlite'),
        path.join(site, 'static/examples/order/p2-isolation/fixture.json'), path.join(output, 'extras'), ...(runtime === 'public' ? ['--public-read-controls'] : [])]);
      await command('isolation-sql-controls', 'python3', [path.join(cpp, 'order/isolation/test_checker.py'), path.join(business, 'seed.sqlite'),
        path.join(site, 'static/examples/order/p2-isolation/fixture.json'), path.join(output, 'sql-controls')]);
    }
    assert.deepEqual(fingerprint(path.join(workspace, 'cpp_lib_core/lib')), receipt.sdkBefore, 'Generated SDK changed');
    if (runtime === 'source') {
      assert.equal((await command('runtime-commit-after', 'git', ['-C', runtimeSource, 'rev-parse', 'HEAD'])).text.trim(), receipt.runtimeSource.commit);
      assert.equal((await command('runtime-clean-after', 'git', ['-C', runtimeSource, 'status', '--porcelain'])).text.trim(), '', 'Source runtime changed during qualification');
    }
    receipt.status = receipt.business.qualification;
  } catch (error) {receipt.status = 'FAIL'; receipt.error = error.stack; throw error;}
  finally {
    // Every child close has been awaited. Retain models, SDK, DBs, corrupt
    // controls, raw diagnostics and the isolated Conan cache; remove only the
    // three build/install paths registered before any process was started.
    for (const entry of receipt.cleanup.filter(e => e.status === 'REGISTERED')) {
      if (fs.existsSync(entry.path)) {
        const size = directory => fs.readdirSync(directory, {withFileTypes: true}).reduce((sum, item) => {
          const file = path.join(directory, item.name);
          return sum + (item.isDirectory() ? size(file) : fs.lstatSync(file).size);
        }, 0);
        entry.removedBytes = size(entry.path);
        fs.rmSync(entry.path, {recursive: true});
      } else entry.removedBytes = 0;
      entry.status = 'REMOVED_AFTER_CHILD_CLOSE';
    }
    receipt.finishedAt = new Date().toISOString(); save();
  }
  return receipt;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = {};
  for (let i = 2; i < process.argv.length; i += 2) {
    const key = {'--scenario': 'scenario', '--runtime': 'runtime', '--output': 'output', '--cache-dir': 'cache', '--runtime-source': 'runtimeSource'}[process.argv[i]];
    assert(key && process.argv[i + 1], 'Usage: cpp-native-suite.mjs --scenario school|order|isolation --runtime public|source --output NEW_DIR --cache-dir NEW_DIR [--runtime-source CLEAN_CHECKOUT]');
    options[key] = process.argv[i + 1];
  }
  const result = await runNativeSuite(options);
  console.log(JSON.stringify({status: result.status, scenario: result.scenario, runtime: result.runtime, business: result.business}, null, 2));
}
