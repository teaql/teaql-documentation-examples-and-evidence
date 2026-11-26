import {runSchoolTransactions} from "./school-transactions.mjs";
import {prepareExtraRuntime, verifyExtraRuntime} from './school-extra-runtimes.mjs';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertStableSchoolSnapshots } from './school-evidence.mjs';
import { sourceFingerprint, assertGoResolution, assertSameRuntimeSource, qualification, assertTypeScriptResolution, typeScriptPackageFingerprint } from './school-runtime-source.mjs';
import { advancedAssistActions, advancedPhases, advancedAuditReasons, evaluateAdvancedReports, assertAdvancedSnapshots } from './school-advanced.mjs';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtures = path.join(site, 'static/examples/school');
const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node scripts/school-examples.mjs [--suite basic|advanced] [--language java,rust,typescript,python,go,dotnet,swift] [--output NEW_DIRECTORY] [--stage all|generate|build|verify] [--cache-dir DEPENDENCY_CACHE] [--go-runtime LOCAL_GIT_CHECKOUT] [--typescript-runtime LOCAL_GIT_CHECKOUT] [--python-runtime LOCAL_GIT_CHECKOUT] [--rust-runtime LOCAL_GIT_CHECKOUT] [--dotnet-runtime LOCAL_GIT_CHECKOUT]');
  process.exit(0);
}
for (let index = 0; index < args.length; index += 2) {
  if (!['--suite', '--language', '--output', '--stage', '--cache-dir', '--go-runtime', '--typescript-runtime', '--python-runtime', '--rust-runtime', '--dotnet-runtime'].includes(args[index]) || !args[index + 1] || args[index + 1].startsWith('--'))
    throw new Error(`Invalid option ${args[index]}; use --help`);
}
function option(name, fallback) {
  const index = args.indexOf(name);
  return index < 0 ? fallback : args[index + 1];
}
const languages = ['java', 'rust', 'typescript', 'python', 'go', 'dotnet', 'swift'];
const selected = option('--language', languages.join(',')).split(',');
const stage = option('--stage', 'all');
const suite = option('--suite', 'basic');
if (!['basic', 'advanced'].includes(suite)) throw new Error('Use --suite basic|advanced');
const applicationFixtures = suite === 'advanced' ? path.join(fixtures, 'advanced') : fixtures;
if (new Set(selected).size !== selected.length || !selected.every(x => languages.includes(x)) || !['all', 'generate', 'build', 'verify'].includes(stage))
  throw new Error('Use --language java,rust,typescript,python,go,dotnet,swift and --stage all|generate|build|verify');
const output = path.resolve(option('--output', path.join(site, 'artifacts/school', new Date().toISOString().replaceAll(':', '-'))));
const cache = path.resolve(option('--cache-dir', output));
const goRuntime = option('--go-runtime', null);
const typescriptRuntime = option('--typescript-runtime', null);
const extraRuntimes = Object.fromEntries(['python', 'rust', 'dotnet'].map(l => [l, option(`--${l}-runtime`, null)]));
for (const [l, value] of Object.entries(extraRuntimes)) if (value && !selected.includes(l)) throw new Error(`--${l}-runtime requires ${l} in --language`);
if (typescriptRuntime && !selected.includes('typescript')) throw new Error('--typescript-runtime requires TypeScript in --language');
if (goRuntime && !selected.includes('go')) throw new Error('--go-runtime requires Go in --language');
const cli = process.env.TEAQL_CLI || 'cargo-teaql';
const python = process.env.PYTHON || 'python3';
const dotnet = process.env.DOTNET || 'dotnet';
const key = language => language === 'go' ? 'golang' : language;
const directory = language => path.join(output, key(language));
const application = language => path.join(directory(language), `${key(language)}-app-console`);
const digest = data => createHash('sha256').update(data).digest('hex');
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
fs.mkdirSync(output, {recursive: true});
const ledger = [];
const ledgerFile = path.join(output, `commands-${stage}-${Date.now()}.json`);

async function command(label, executable, argv, cwd = output, env = {}) {
  const log = path.join(output, `${label}-${Date.now()}.log`);
  const fd = fs.openSync(log, 'w');
  const record = {label, executable, args: argv, cwd, environment: env,
    log: path.relative(output, log), startedAt: new Date().toISOString()};
  ledger.push(record);
  const result = await new Promise(resolve => {
    const child = spawn(executable, argv, {cwd, env: {...process.env, ...env}, stdio: ['ignore', fd, fd]});
    const timeout = setTimeout(() => child.kill('SIGTERM'), 20 * 60 * 1000);
    child.once('error', error => { clearTimeout(timeout); resolve({exitCode: null, error: error.message}); });
    child.once('close', (code, signal) => { clearTimeout(timeout); resolve({exitCode: code, signal}); });
  });
  fs.closeSync(fd);
  Object.assign(record, result, {finishedAt: new Date().toISOString()});
  write(ledgerFile, ledger);
  if (result.exitCode !== 0) {
    const error = new Error(`${label} failed: ${result.error || result.signal || result.exitCode}; see ${log}`);
    error.log = log;
    throw error;
  }
  return fs.readFileSync(log, 'utf8');
}

function originalFiles(root) {
  const result = {};
  function visit(dir) {
    for (const item of fs.readdirSync(dir, {withFileTypes: true})) {
      const file = path.join(dir, item.name);
      if (item.isDirectory()) visit(file);
      else if (item.isFile()) result[path.relative(root, file)] = digest(fs.readFileSync(file));
    }
  }
  visit(root);
  return result;
}

async function stamp(model) {
  if (process.env.TEAQL_SKILL_DIR)
    await command('provenance', python, [path.join(process.env.TEAQL_SKILL_DIR, 'scripts/model_provenance.py'), 'stamp', '--input', model]);
}

async function runtimeSource(language) {
  const selected = language === 'go' ? goRuntime : language === 'typescript' ? typescriptRuntime : extraRuntimes[language];
  if (!selected) return {kind: 'release'};
  const root = fs.realpathSync(path.resolve(selected));
  const git = async (...argv) => (await command(language + '-runtime-' + argv[0], 'git', ['-C', root, ...argv])).trim();
  if (fs.realpathSync(await git('rev-parse', '--show-toplevel')) !== root)
    throw new Error(`--${language}-runtime must point to the runtime Git root`);
  if (language === 'go' && !/^module github.com\/teaql\/teaql-golang\s*$/m.test(fs.readFileSync(path.join(root, 'go.mod'), 'utf8')))
    throw new Error('--go-runtime is not the TeaQL Go runtime');
  if (language === 'typescript' && JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).name !== '@teaql/teaql')
    throw new Error('--typescript-runtime is not the TeaQL TypeScript runtime');
  const marker = {python: 'src/teaql/sql/executor.py', rust: 'teaql-runtime/Cargo.toml', dotnet: 'src/TeaQL.Runtime/TeaQL.Runtime.csproj'}[language];
  if (marker && !fs.existsSync(path.join(root, marker))) throw new Error(`Not the ${language} runtime checkout`);
  const commit = await git('rev-parse', 'HEAD');
  const status = await git('status', '--porcelain', ...(language === 'typescript' ? ['--', '.', ':(exclude)dist/**'] : language === 'python' ? ['--', '.', ':(exclude)src/teaql.egg-info/**'] : []));
  // TypeScript commits dist/ build products; fingerprint those separately in the
  // packed and installed artifact so a fresh build does not look like source drift.
  const files = (await git('ls-files', '-z', '--cached', '--others', '--exclude-standard')).split('\0')
    .filter(file => file && !(language === 'typescript' && file.startsWith('dist/')) && !(language === 'python' && file.startsWith('src/teaql.egg-info/')));
  return {kind: 'workspace', path: root, commit, dirty: Boolean(status), sourceSha256: sourceFingerprint(root, files)};
}

async function generate(language) {
  const dir = directory(language);
  if (fs.existsSync(dir)) throw new Error(`Generation needs a new output directory: ${dir}`);
  fs.mkdirSync(dir);
  const model = path.join(output, 'model.xml');
  for (const target of ['java', 'rust', 'go'].includes(language)
    ? [`${key(language)}-lib-core`, `${key(language)}-app-console`] : [`${key(language)}-app-console`]) {
    await stamp(model);
    await command(`generate-${target}`, cli, [target, '--input', model, '--output', path.join(dir, target)]);
  }
  write(path.join(dir, 'generated-files.json'), originalFiles(dir));
  const assist = path.join(dir, 'assist');
  fs.mkdirSync(assist);
  for (const action of ['ensure-schema', 'runtime-custom', 'create/school', 'query/school', 'query/school.name', 'query/platform',
    ...(suite === 'advanced' ? advancedAssistActions : [])]) {
    await stamp(model);
    const text = await command(`assist-${key(language)}-${action.replaceAll('/', '-')}`, cli,
      [`${key(language)}-assist-${action}`, '--input', model]);
    fs.writeFileSync(path.join(assist, action.replaceAll('/', '-') + '.md'), text);
  }
  write(path.join(dir, 'generation.json'), {status: 'PASS', suite, modelSha256: digest(fs.readFileSync(model))});
}

function installExample(language) {
  const app = application(language);
  const entries = {rust: 'src/main.rs', typescript: 'src/main.ts', python: 'app/main.py', go: 'src/main.go', dotnet: 'Program.cs', swift: 'Sources/TeaQLConsole/main.swift'};
  if (language === 'java') {
    const src = path.join(app, 'src/main/java/com/example/schoolmanagementservice');
    fs.copyFileSync(path.join(applicationFixtures, 'java/SchoolCheck.java'), path.join(src, 'SchoolCheck.java'));
    const entry = path.join(src, 'App.java');
    const text = fs.readFileSync(entry, 'utf8');
    const hook = 'SchoolCheck.run(properties.getProperty("phase"), context);';
    if (!text.includes(hook)) {
      const marker = '// Add your CLI logic here, using Q/E and context.';
      if (text.split(marker).length !== 2) throw new Error('Java console integration point changed; review the new template');
      fs.writeFileSync(entry, text.replace(marker, hook));
    }
  } else {
    const destination = path.join(app, entries[language]);
    fs.copyFileSync(path.join(applicationFixtures, language, path.basename(destination)), destination);
  }
  // Retain upstream guides; provide the maintained fixture contract alongside them.
  fs.copyFileSync(path.join(fixtures, 'AGENTS.md'), path.join(app, 'SCHOOL-EXAMPLE-AGENTS.md'));
  if (suite === 'advanced' && language === 'rust') {
    const manifest = path.join(app, 'Cargo.toml');
    const contents = fs.readFileSync(manifest, 'utf8');
    if (!/^serde_json\s*=/m.test(contents)) fs.appendFileSync(manifest, '\nserde_json = "1"\n');
  }
}

const environment = language => ({
  CARGO_TARGET_DIR: path.join(directory(language), 'target'),
  GOWORK: 'off',
  DOTNET_CLI_TELEMETRY_OPTOUT: '1',
  DOTNET_NOLOGO: '1',
  PYTHONOPTIMIZE: '',
  TEAQL_SQL_LOG: '_full',
  TEAQL_LOG_ENDPOINT: 'stdout',
  NUGET_PACKAGES: path.join(cache, 'nuget-packages'),
});

async function build(language) {
  write(path.join(directory(language), 'build.json'), {status: 'RUNNING'});
  write(path.join(directory(language), 'verification.json'), {status: 'NOT RUN', reason: 'Build restarted'});
  installExample(language);
  const app = application(language), env = environment(language);
  const source = await runtimeSource(language);
  write(path.join(directory(language), 'runtime-source.json'), source);
  if (language === 'go' && source.kind === 'workspace') {
    const work = fs.mkdtempSync(path.join(directory(language), 'runtime-workspace-'));
    await command('go-workspace-init', 'go', ['work', 'init', source.path, app,
      path.join(directory(language), 'golang-lib-core')], work, {GOWORK: 'off'});
    env.GOWORK = path.join(work, 'go.work');
  }
  const run = (label, exe, argv, cwd = app) => command(`${language}-${label}`, exe, argv, cwd, env);
  let toolchain, runtimePackage;
  switch (language) {
    case 'java':
      toolchain = await run('toolchain', 'java', ['-version']);
      await run('library', 'mvn', ['-B', `-Dmaven.repo.local=${path.join(cache, 'maven-repository')}`, 'install', '-DskipTests'], path.join(directory(language), 'java-lib-core/lib'));
      await run('build', 'mvn', ['-B', `-Dmaven.repo.local=${path.join(cache, 'maven-repository')}`, 'package', '-DskipTests']);
      break;
    case 'rust':
      toolchain = await run('toolchain', 'rustc', ['--version']);
      if (source.kind === 'workspace') runtimePackage = await prepareExtraRuntime({language, source, dir: directory(language), app, env, run, python, dotnet});
      else await run('build', 'cargo', ['build']);
      break;
    case 'typescript':
      toolchain = await run('toolchain', 'node', ['--version']);
      // Reinstall the generated dependency from its lock before any explicit override.
      await run('install', 'npm', [fs.existsSync(path.join(app, 'package-lock.json')) ? 'ci' : 'install', '--no-audit', '--no-fund']);
      if (source.kind === 'workspace') {
        await run('runtime-install', 'npm', ['ci', '--no-audit', '--no-fund'], source.path);
        await run('runtime-build', 'npm', ['run', 'build'], source.path);
        const packed = fs.mkdtempSync(path.join(directory(language), 'runtime-workspace-'));
        const [metadata] = JSON.parse(await run('runtime-pack', 'npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', packed], source.path));
        const archive = path.join(packed, metadata.filename);
        await run('runtime-unpack', 'tar', ['-xzf', archive, '-C', packed]);
        runtimePackage = {archive, archiveSha256: digest(fs.readFileSync(archive)), version: metadata.version,
          packageSha256: typeScriptPackageFingerprint(path.join(packed, 'package'))};
        await run('runtime-install-package', 'npm', ['install', '--no-save', '--package-lock=false', '--no-audit', '--no-fund', `teaql-ts@file:${archive}`]);
        assertSameRuntimeSource(source, await runtimeSource(language));
      }
      await run('build', 'npm', ['run', 'build']);
      break;
    case 'python':
      toolchain = await run('toolchain', python, ['--version']);
      await run('venv', python, ['-m', 'venv', '.venv']);
      await run('install', path.join(app, '.venv/bin/python'), ['-m', 'pip', 'install', '.']);
      if (source.kind === 'workspace') runtimePackage = await prepareExtraRuntime({language, source, dir: directory(language), app, env, run, python, dotnet});
      await run('build', path.join(app, '.venv/bin/python'), ['-m', 'compileall', '-q', 'app']);
      break;
    case 'go':
      toolchain = await run('toolchain', 'go', ['version']);
      await run('resolve', 'go', ['mod', 'tidy']);
      await run('build', 'go', ['build', '-o', path.join(directory(language), 'school'), './src']);
      break;
    case 'dotnet':
      toolchain = await run('toolchain', dotnet, ['--version']);
      if (source.kind === 'workspace') runtimePackage = await prepareExtraRuntime({language, source, dir: directory(language), app, env, run, python, dotnet});
      else await run('build', dotnet, ['build', '-p:UseSharedCompilation=false']);
      break;
    case 'swift':
      toolchain = await run('toolchain', 'swift', ['--version']);
      await run('build', 'swift', ['build']);
      break;
  }
  const manifestPaths = {
    java: ['java-lib-core/lib/pom.xml', 'java-app-console/pom.xml'],
    rust: ['rust-lib-core/lib/Cargo.toml', 'rust-app-console/Cargo.toml', 'rust-app-console/Cargo.lock'],
    typescript: ['typescript-app-console/package.json', 'typescript-app-console/package-lock.json'],
    python: ['python-app-console/pyproject.toml'],
    go: ['golang-lib-core/go.mod', 'golang-app-console/go.mod', 'golang-app-console/go.sum'],
    dotnet: ['dotnet-app-console/school-management-service-console.csproj', 'dotnet-app-console/obj/project.assets.json'],
    swift: ['swift-app-console/Package.swift', 'swift-app-console/Package.resolved'],
  }[language];
  const manifests = {};
  for (const file of manifestPaths) manifests[file] = digest(fs.readFileSync(path.join(directory(language), file)));
  if (language === 'python') await run('resolved-dependencies', path.join(app, '.venv/bin/python'), ['-m', 'pip', 'freeze']);
  let runtimeResolution;
  if (language === 'go') {
    runtimeResolution = JSON.parse(await run('resolved-dependencies', 'go', ['list', '-m', '-json', 'github.com/teaql/teaql-golang']));
    assertGoResolution(source, runtimeResolution);
    assertSameRuntimeSource(source, await runtimeSource(language));
  }
  if (language === 'typescript') runtimeResolution = await typeScriptResolution(source, runtimePackage);
  if (extraRuntimes[language]) {
    runtimeResolution = await verifyExtraRuntime({language, metadata: runtimePackage, app, dir: directory(language), command, python, site});
    assertSameRuntimeSource(source, await runtimeSource(language));
  }
  write(path.join(directory(language), 'build.json'), {status: 'PASS', toolchain: toolchain.trim(), manifests,
    suite, applicationSources: originalFiles(path.join(applicationFixtures, language)), runtimeSource: source, runtimeResolution, runtimePackage,
    qualification: qualification(source), goWork: env.GOWORK});
}

async function typeScriptResolution(source, runtimePackage) {
  const app = application('typescript');
  const resolution = JSON.parse(await command('typescript-resolved-dependencies', 'node',
    [path.join(site, 'scripts/school-typescript-resolution.mjs'), app], app));
  const locked = JSON.parse(fs.readFileSync(path.join(app, 'package-lock.json'))).packages['node_modules/teaql-ts'];
  assertTypeScriptResolution(source, resolution, {root: path.join(app, 'node_modules/teaql-ts'),
    version: runtimePackage?.version || locked.version, resolved: locked.resolved,
    packageSha256: runtimePackage?.packageSha256});
  if (runtimePackage && digest(fs.readFileSync(runtimePackage.archive)) !== runtimePackage.archiveSha256)
    throw new Error('Packed workspace runtime changed since build');
  return resolution;
}

function launch(language, phase, database) {
  const dir = directory(language), app = application(language);
  switch (language) {
    case 'java': return ['java', ['-jar', 'target/school-management-service-0.0.1-SNAPSHOT.jar', `--phase=${phase}`, `--teaql.datasource.url=jdbc:sqlite:${database}`]];
    case 'rust': return [path.join(dir, 'target/debug/school-management-service-core-workspace'), [phase]];
    case 'typescript': return ['node', ['-r', 'ts-node/register', 'src/main.ts', phase]];
    case 'python': return [path.join(app, '.venv/bin/python'), ['-m', 'app.main', phase]];
    case 'go': return [path.join(dir, 'school'), [phase]];
    case 'dotnet': return [dotnet, ['bin/Debug/net8.0/school-management-service-console.dll', phase]];
    case 'swift': return [path.join(app, '.build/debug/TeaQLConsole'), [phase]];
  }
}

async function verifyAdvanced(language, database, env) {
  const expectations = JSON.parse(fs.readFileSync(path.join(applicationFixtures, 'expectations.json')));
  const cases = Object.fromEntries(Object.values(expectations).flatMap(items => Object.keys(items))
    .map(name => [name, {status: 'NOT RUN', reason: 'A prerequisite did not pass'}]));
  const snapshots = [], scenarioResults = {}, phaseResults = [], errors = [];
  let transactionResults = [];
  for (const phase of advancedPhases) {
    const phaseResult = {phase, runs: []};
    phaseResults.push(phaseResult);
    const isolatedRead = ['query', 'read-delete'].includes(phase);
    const scenarios = isolatedRead ? Object.keys(expectations[phase]) : [null];
    for (const scenario of scenarios) {
      const [exe, argv] = launch(language, phase, database);
      let log = '', nativeError;
      try {
        log = await command(`${language}-${phase}${scenario ? '-' + scenario : ''}`, exe, argv,
          application(language), {...env, ...(scenario ? {SCHOOL_SCENARIO: scenario} : {})});
        if (!log.includes(`SCHOOL_OK phase=${phase}`)) throw new Error('Missing native assertion marker');
        const reason = advancedAuditReasons[phase];
        if (reason && (!log.includes(reason) || !log.includes('auditReason'))) throw new Error('Missing provider audit-reason evidence');
      } catch (error) {
        nativeError = error.message;
        if (error.log) log = fs.readFileSync(error.log, 'utf8');
        errors.push(`${phase}/${scenario || 'process'}: ${nativeError}`);
      }
      const checked = evaluateAdvancedReports(log, phase, expectations, scenario);
      Object.assign(cases, checked.cases);
      scenarioResults[phase] = {...scenarioResults[phase], ...checked.reports};
      errors.push(...checked.errors);
      phaseResult.runs.push({scenario, status: nativeError || checked.errors.length ? 'FAIL' : 'PASS',
        log: ledger.at(-1)?.log, error: nativeError});
      // Each read scenario starts a fresh process; ensure even a failed read did not mutate data.
      if (isolatedRead) {
        try {
          const after = JSON.parse(await command(`${language}-database-${phase}-${scenario}`, python,
            [path.join(applicationFixtures, 'check_database.py'), database, phase, env.SCHOOL_FIXTURE]));
          if (JSON.stringify(after) !== JSON.stringify(snapshots.at(-1))) throw new Error(`${scenario} changed persisted rows`);
        } catch (error) { errors.push(error.message); phaseResult.databaseError = error.message; }
      }
    }
    try {
      snapshots.push(JSON.parse(await command(`${language}-database-${snapshots.length}`, python,
        [path.join(applicationFixtures, 'check_database.py'), database, phase, env.SCHOOL_FIXTURE])));
      phaseResult.database = 'PASS';
      if (phase === 'seed') {
        const extra = await runSchoolTransactions({language, database, before: snapshots.at(-1), env, expectations,
          command, launch, app: application(language), output, python, checker: path.join(applicationFixtures, 'check_database.py')});
        Object.assign(cases, extra.cases); scenarioResults.transaction = extra.results;
        transactionResults = extra.evidence.map(item => ({...item, logs: ledger.filter(entry => entry.label.startsWith(`${language}-${item.scenario}`)).map(entry => ({label: entry.label, log: entry.log, sha256: digest(fs.readFileSync(path.join(output, entry.log))), exitCode: entry.exitCode}))})); errors.push(...extra.errors);
      }
    } catch (error) {
      phaseResult.database = 'FAIL'; phaseResult.databaseError = error.message; errors.push(error.message);
      break; // Later mutations require the exact previous persisted state.
    }
  }
  if (snapshots.length === advancedPhases.length) {
    try { assertAdvancedSnapshots(snapshots); } catch (error) { errors.push(error.message); }
  }
  return {snapshots, scenarioResults, cases, phaseResults, transactionResults, errors};
}

async function verify(language) {
  const dir = directory(language), app = application(language);
  write(path.join(dir, 'verification.json'), {status: 'RUNNING'});
  const built = JSON.parse(fs.readFileSync(path.join(dir, 'build.json')));
  if (built.status !== 'PASS') throw new Error('Build has not passed');
  const source = await runtimeSource(language);
  assertSameRuntimeSource(built.runtimeSource || {kind: 'release'}, source);
  if (language === 'typescript') {
    if (!built.runtimeResolution) throw new Error('Rebuild TypeScript to record exact runtime package resolution');
    const resolved = await typeScriptResolution(source, built.runtimePackage);
    if (built.runtimeResolution && JSON.stringify(resolved) !== JSON.stringify(built.runtimeResolution))
      throw new Error('Installed TypeScript runtime changed since build');
  }
  if (extraRuntimes[language]) {
    const resolved = await verifyExtraRuntime({language, metadata: built.runtimePackage, app, dir, command, python, site});
    if (JSON.stringify(resolved) !== JSON.stringify(built.runtimeResolution)) throw new Error('Workspace runtime artifacts changed since build');
  }
  if ((built.suite || 'basic') !== suite) throw new Error('Example suite changed since build; rebuild first');
  if (built.applicationSources && JSON.stringify(built.applicationSources) !== JSON.stringify(originalFiles(path.join(applicationFixtures, language))))
    throw new Error('Application example changed since build; rebuild before verification');
  const database = path.join(dir, `school-${Date.now()}.sqlite`);
  const env = {...environment(language), SCHOOL_DATABASE: database,
    SCHOOL_FIXTURE: path.join(fixtures, 'advanced/fixture.json'),
    SCHOOL_MANAGEMENT_SERVICE_CORE_DATABASE_URL: language === 'rust' ? `sqlite://${database}` : database};
  const phases = suite === 'advanced' ? advancedPhases : ['bootstrap', 'bootstrap', 'create', 'read'];
  let snapshots = [], scenarioResults = {}, cases, phaseResults, transactionResults, errors = [];
  if (suite === 'advanced') {
    ({snapshots, scenarioResults, cases, phaseResults, transactionResults, errors} = await verifyAdvanced(language, database, env));
  } else {
    for (const phase of phases) {
      const [exe, argv] = launch(language, phase, database);
      const log = await command(`${language}-${phase}`, exe, argv, app, env);
      if (!log.includes(`SCHOOL_OK phase=${phase}`)) throw new Error(`${language}/${phase}: missing native assertion marker`);
      if (phase === 'create' && (!log.includes('Create the documented School fixture') || !log.includes('auditReason')))
        throw new Error(`${language}: provider audit-reason evidence is missing`);
      snapshots.push(JSON.parse(await command(`${language}-database-${snapshots.length}`, python,
        [path.join(fixtures, 'check_database.py'), database, phase === 'bootstrap' ? '0' : '1'])));
    }
    assertStableSchoolSnapshots(snapshots);
  }
  if (language === 'go' || language === 'typescript' || extraRuntimes[language]) assertSameRuntimeSource(source, await runtimeSource(language));
  if (language === 'typescript') await typeScriptResolution(source, built.runtimePackage);
  const originals = path.join(dir, 'generated-files.json');
  if (!fs.existsSync(originals)) throw new Error('Missing generated-file fingerprints; generate a fresh workspace');
  if (fs.existsSync(originals)) {
    const editable = /-app-console\/(src\/main\.(rs|go|ts)|app\/main\.py|Program\.cs|Sources\/TeaQLConsole\/main\.swift|src\/main\/java\/com\/example\/schoolmanagementservice\/App\.java|go\.mod)$/;
    for (const [file, hash] of Object.entries(JSON.parse(fs.readFileSync(originals)))) {
      const advancedManifest = suite === 'advanced' && file === 'rust-app-console/Cargo.toml';
      if (!editable.test(file) && !advancedManifest && digest(fs.readFileSync(path.join(dir, file))) !== hash)
        throw new Error(`Generated file changed: ${file}`);
    }
  }
  write(path.join(dir, 'verification.json'), {status: errors.length ? 'FAIL' : 'PASS', database: path.basename(database),
    suite, phases, snapshots, scenarioResults, cases, phaseResults, transactionResults, errors, generatedFilesUnchanged: fs.existsSync(originals),
    runtimeSource: source, qualification: qualification(source)});
  if (errors.length) throw new Error(`Advanced verification failed: ${errors.join("; ")}`);
}

if (stage === 'generate' || stage === 'all') {
  const model = path.join(output, 'model.xml');
  if (fs.existsSync(model)) throw new Error('Use a new --output for a fresh generation run');
  fs.copyFileSync(path.join(fixtures, 'model.xml'), model);
  const client = await command('client', cli, ['--version']);
  if (!/(?:^|\s)2\.0\.14(?:\s|$)/.test(client)) throw new Error('This fixture requires cargo-teaql 2.0.14');
  await command('services', cli, ['services']);
  await stamp(model);
  const evaluation = await command('evaluate', cli, ['evaluate', '--input', model]);
  if (!/\*\*Errors\*\*:\s*0\b/.test(evaluation)) throw new Error('Model evaluation did not report zero errors');
  const response = await fetch('https://api.teaql.io/latest/version/', {signal: AbortSignal.timeout(60_000)});
  if (!response.ok) throw new Error(`Version metadata: HTTP ${response.status}`);
  fs.writeFileSync(path.join(output, 'generator-versions.md'), await response.text());
}
for (const language of selected) {
  try {
    if (stage === 'generate' || stage === 'all') await generate(language);
    if (stage === 'build' || stage === 'all') await build(language);
    if (stage === 'verify' || stage === 'all') await verify(language);
    const suffix = (language === 'go' && goRuntime) || (language === 'typescript' && typescriptRuntime) || extraRuntimes[language]
      ? (['all', 'verify'].includes(stage) ? ' [WORKSPACE PASS — RELEASE PENDING]' : ' [workspace selected; release pending]') : '';
    console.log(`PASS ${language} ${stage}${suffix}`);
  } catch (error) {
    fs.mkdirSync(directory(language), {recursive: true});
    write(path.join(directory(language), `failure-${stage}-${Date.now()}.json`), {status: 'FAIL', error: error.message});
    const running = ['build.json', 'verification.json'].filter(file => fs.existsSync(path.join(directory(language), file))
      && JSON.parse(fs.readFileSync(path.join(directory(language), file))).status === 'RUNNING');
    for (const file of running) write(path.join(directory(language), file), {status: 'FAIL', error: error.message});
    console.error(`FAIL ${language}: ${error.message}`);
    process.exitCode = 1;
  }
}
console.log(`Evidence: ${output}`);
