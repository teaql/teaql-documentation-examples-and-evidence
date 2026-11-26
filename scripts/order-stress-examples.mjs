import assert from 'node:assert/strict';
import {verifyOrderStress} from './order-stress.mjs';
import {verifyExtraRuntime} from './school-extra-runtimes.mjs';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sourceFingerprint, assertGoResolution, assertSameRuntimeSource, qualification, assertTypeScriptResolution, typeScriptPackageFingerprint} from './school-runtime-source.mjs';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtures = path.join(site, 'static/examples/order');
const applicationFixtures = path.join(fixtures, 'p2-stress/native');
const args = process.argv.slice(2);
const languages = ['java', 'rust', 'typescript', 'python', 'go', 'dotnet', 'swift'];
const allowed = ['--profile','--language','--output','--stage','--cache-dir','--java-package',...['java','go','typescript','python','rust','dotnet'].map(l=>`--${l}-runtime`)];
if (args.includes('--help')) { console.log('Usage: node scripts/order-stress-examples.mjs [--language java,rust,typescript,python,go,dotnet,swift] [--stage build|verify] [--output EXISTING_GENERATED_DIRECTORY] [--cache-dir PATH] [--<language>-runtime CHECKOUT]'); process.exit(0); }
for (let i=0;i<args.length;i+=2) if (!allowed.includes(args[i]) || !args[i+1] || args[i+1].startsWith('--')) throw new Error(`Invalid option ${args[i]}`);
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name)+1] : fallback;
const selected = option('--language',languages.join(',')).split(',');
const stage = option('--stage','verify');
if (['all','generate'].includes(stage)) throw new Error('This local-evidence stage reuses the exact-model generated workspace; use --stage build or verify.');
if (new Set(selected).size !== selected.length || !selected.every(l=>languages.includes(l)) || !['build','verify'].includes(stage)) throw new Error('Invalid language or stage');
const suite = 'order-stress';
const output = path.resolve(option('--output',path.join(site,'artifacts/order-stress',new Date().toISOString().replaceAll(':','-'))));
const cache = path.resolve(option('--cache-dir',output));
const javaRuntime=option('--java-runtime',null),javaPackageFile=option('--java-package',null)?path.resolve(option('--java-package',null)):null;
const goRuntime = option('--go-runtime',null), typescriptRuntime = option('--typescript-runtime',null);
const extraRuntimes = Object.fromEntries(['python','rust','dotnet'].map(l=>[l,option(`--${l}-runtime`,null)]));
for (const l of ['java','go','typescript','python','rust','dotnet']) if(option(`--${l}-runtime`,null) && !selected.includes(l)) throw new Error(`--${l}-runtime requires selected language`);
const python = process.env.PYTHON || 'python3';
const dotnet = process.env.DOTNET || 'dotnet';
const key = language => language === 'go' ? 'golang' : language;
const directory = language => path.join(output,key(language));
const application = language => path.join(directory(language),`${key(language)}-app-console`);
const digest = data => createHash('sha256').update(data).digest('hex');
const write = (file,data) => fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
fs.mkdirSync(output,{recursive:true});
const ledger = [];
const ledgerFile = path.join(output,`stress-commands-${stage}-${Date.now()}.json`);
async function command(label, executable, argv, cwd = output, env = {}) {
  const log = path.join(output, `stress-${label}-${Date.now()}.log`);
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

async function runtimeSource(language) {
  const selected = language === 'java' ? javaRuntime : language === 'go' ? goRuntime : language === 'typescript' ? typescriptRuntime : extraRuntimes[language];
  if (!selected) return {kind: 'release'};
  const root = fs.realpathSync(path.resolve(selected));
  const git = async (...argv) => (await command(language + '-runtime-' + argv[0], 'git', ['-C', root, ...argv])).trim();
  if (fs.realpathSync(await git('rev-parse', '--show-toplevel')) !== root)
    throw new Error(`--${language}-runtime must point to the runtime Git root`);
  if (language === 'go' && !/^module github.com\/teaql\/teaql-golang\s*$/m.test(fs.readFileSync(path.join(root, 'go.mod'), 'utf8')))
    throw new Error('--go-runtime is not the TeaQL Go runtime');
  if (language === 'typescript' && JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).name !== '@teaql/teaql')
    throw new Error('--typescript-runtime is not the TeaQL TypeScript runtime');
  const marker = {java:'teaql-provider-jdbc/src/main/java/io/teaql/provider/jdbc/JdbcSqlExecutor.java',python: 'src/teaql/sql/executor.py', rust: 'teaql-runtime/Cargo.toml', dotnet: 'src/TeaQL.Runtime/TeaQL.Runtime.csproj'}[language];
  if (marker && !fs.existsSync(path.join(root, marker))) throw new Error(`Not the ${language} runtime checkout`);
  const commit = await git('rev-parse', 'HEAD');
  const status = await git('status', '--porcelain', ...(language === 'typescript' ? ['--', '.', ':(exclude)dist/**'] : language === 'python' ? ['--', '.', ':(exclude)src/teaql.egg-info/**'] : []));
  // TypeScript commits dist/ build products; fingerprint those separately in the
  // packed and installed artifact so a fresh build does not look like source drift.
  const files = (await git('ls-files', '-z', '--cached', '--others', '--exclude-standard')).split('\0')
    .filter(file => file && !(language === 'typescript' && file.startsWith('dist/')) && !(language === 'python' && file.startsWith('src/teaql.egg-info/')));
  return {kind: 'workspace', path: root, commit, dirty: Boolean(status), sourceSha256: sourceFingerprint(root, files)};
}

function suiteInputs() {
  return Object.fromEntries(['model.xml','fixture.json','scenario-catalog.json','check_database.py','install_fault.py','AGENTS.md'].map(file=>['static/examples/order/p2-stress/'+file,digest(fs.readFileSync(path.join(fixtures,'p2-stress',file)))])
    .concat(['order-stress-examples.mjs','order-stress.mjs','order-faults-java-runtime.py','order-stock.mjs','school-extra-runtimes.mjs','school-runtime-source.mjs','school-typescript-resolution.mjs','school-runtime-archive.py'].map(file=>['scripts/'+file,digest(fs.readFileSync(path.join(site,'scripts',file)))])));
}
function executionFiles(language) {
  const app=application(language),dir=directory(language);
  const entries={java:['target/order-workflow-service-0.0.1-SNAPSHOT.jar','src/main/java/com/example/orderworkflowservice/OrderCheck.java'],
    rust:['src/main.rs'],typescript:['src/main.ts'],python:['app/main.py'],go:['src/main.go'],
    dotnet:['Program.cs','bin/Debug/net8.0/order-workflow-service-console.dll'],swift:['Sources/TeaQLConsole/main.swift','.build/debug/TeaQLConsole']}[language].map(file=>path.join(app,file));
  if(language==='go')entries.push(path.join(dir,'order'));
  if(language==='rust')entries.push(path.join(dir,'target/debug/order-workflow-service-core-workspace'));
  return Object.fromEntries(entries.map(file=>[path.relative(dir,file),digest(fs.readFileSync(file))]));
}

function installExample(language) {
  const app = application(language);
  const entries = {rust: 'src/main.rs', typescript: 'src/main.ts', python: 'app/main.py', go: 'src/main.go', dotnet: 'Program.cs', swift: 'Sources/TeaQLConsole/main.swift'};
  if (language === 'java') {
    const src = path.join(app, 'src/main/java/com/example/orderworkflowservice');
    fs.copyFileSync(path.join(applicationFixtures, 'java/OrderCheck.java'), path.join(src, 'OrderCheck.java'));
    const entry = path.join(src, 'App.java');
    let text = fs.readFileSync(entry, 'utf8').replace('OrderCheck.run(properties.getProperty("phase"), context);','OrderCheck.run(properties.getProperty("phase"), context, source);').replace('if (!"stress".equals(properties.getProperty("phase")))','if (!"stress".equals(properties.getProperty("phase")))');
    if(!text.includes('config.setMaximumPoolSize(2)'))text=text.replace('try (HikariDataSource source', 'config.setMaximumPoolSize(2); config.setMinimumIdle(1);\n        try (HikariDataSource source');
    fs.writeFileSync(entry,text);
    const hook = 'OrderCheck.run(properties.getProperty("phase"), context, source);';
    if (!text.includes(hook)) {
      const marker = '// Add your CLI logic here, using Q/E and context.';
      if (text.split(marker).length !== 2) throw new Error('Java console integration point changed; review the new template');
      fs.writeFileSync(entry, text.replace(marker, hook));
    }
    const wired = fs.readFileSync(entry, 'utf8');
    if (!wired.includes('if (!"stress".equals(properties.getProperty("phase")))'))
      fs.writeFileSync(entry, wired.replace('context.ensureSchema();', 'if (!"stress".equals(properties.getProperty("phase"))) context.ensureSchema();'));
  } else {
    const destination = path.join(app, entries[language]);
    fs.copyFileSync(path.join(applicationFixtures, language, path.basename(destination)), destination);
  }
  // Retain upstream guides; provide the maintained fixture contract alongside them.
  fs.copyFileSync(path.join(fixtures, 'p2-stress/AGENTS.md'), path.join(app, 'ORDER-EXAMPLE-AGENTS.md'));
  if (language === 'rust') {
    const manifest = path.join(app, 'Cargo.toml');
    const contents = fs.readFileSync(manifest, 'utf8');
    if (!/^rusqlite\s*=/m.test(contents)) fs.appendFileSync(manifest, '\nrusqlite = { version = "0.40", features = ["bundled"] }\n');
    if (!/^serde_json\s*=/m.test(contents)) fs.appendFileSync(manifest, '\nserde_json = "1"\n');
    if (!/^teaql-runtime\s*=/m.test(contents)) fs.appendFileSync(manifest, '\nteaql-runtime = "5.0.7"\nasync-trait = "0.1"\n');
  }
}

const environment = language => ({
  CARGO_TARGET_DIR: path.join(directory(language), 'target'),
  GOWORK: 'off',
  GOCACHE: path.join(cache,'go-build'),
  GOPROXY: 'off',
  GOTOOLCHAIN: 'local',
  CARGO_NET_OFFLINE: 'true',
  npm_config_cache: path.join(cache,'npm-local'),
  npm_config_nodedir: process.env.ORDER_NODE_HEADERS || '/tmp/teaql-school-tools/node-v22.23.4-darwin-arm64',
  CLANG_MODULE_CACHE_PATH: path.join(cache,'clang-module-cache'),
  SWIFTPM_MODULECACHE_OVERRIDE: path.join(cache,'swift-module-cache'),
  DOTNET_CLI_TELEMETRY_OPTOUT: '1',
  DOTNET_NOLOGO: '1',
  PYTHONOPTIMIZE: '',
  TEAQL_SQL_LOG: '_full',
  TEAQL_LOG_ENDPOINT: 'stdout',
  NUGET_PACKAGES: path.join(cache, 'nuget-packages'),
});

async function build(language) {
  write(path.join(directory(language), 'stress-build.json'), {status: 'RUNNING'});
  write(path.join(directory(language), 'stress-verification.json'), {status: 'NOT RUN', reason: 'Build restarted'});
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
  const baseline=JSON.parse(fs.readFileSync(path.join(fixtures,'p2-faults/evidence/native-sqlite-2026-10-28.json'))).runtimes[language].build;
  if(language!=='java'||source.kind==='release')assertSameRuntimeSource(source,baseline.runtimeSource);
  let toolchain, runtimePackage=baseline.runtimePackage;
  if(language==='java'&&source.kind==='workspace'){
    assert(javaPackageFile,'Java workspace requires --java-package');runtimePackage=JSON.parse(fs.readFileSync(javaPackageFile));assert.equal(runtimePackage.kind,'java-jdbc-workspace');assert.equal(digest(fs.readFileSync(runtimePackage.source)),runtimePackage.sourceSha256);assert.equal(digest(fs.readFileSync(runtimePackage.test)),runtimePackage.testSha256);assert.equal(digest(fs.readFileSync(runtimePackage.releaseArchive)),runtimePackage.releaseArchiveSha256);
  }
  if(runtimePackage)for(const item of runtimePackage.archives||[runtimePackage])if(item.archive)assert.equal(digest(fs.readFileSync(item.archive)),item.archiveSha256,'Retained runtime archive changed');
  switch (language) {
    case 'java':
      toolchain = await run('toolchain', 'java', ['-version']);
      await run('library', 'mvn', ['-o','-B', `-Dmaven.repo.local=${language==='java'&&runtimePackage?.kind==='java-jdbc-workspace'?runtimePackage.repository:path.join(cache, 'maven-repository')}`, 'install', '-DskipTests'], path.join(directory(language), 'java-lib-core/lib'));
      await run('build', 'mvn', ['-o','-B', `-Dmaven.repo.local=${language==='java'&&runtimePackage?.kind==='java-jdbc-workspace'?runtimePackage.repository:path.join(cache, 'maven-repository')}`, 'package', '-DskipTests']);
      break;
    case 'rust': {
      toolchain = await run('toolchain', 'rustc', ['--version']);
      assert.equal(runtimePackage?.kind,'cargo-workspace');
      await run('build','cargo',['--offline','--config',runtimePackage.config,'build']);
      const actual=JSON.parse(await run('runtime-resolution','cargo',['--offline','--config',runtimePackage.config,'metadata','--format-version','1','--quiet']));
      const names=runtimePackage.resolved.map(p=>p.name);
      const resolved=actual.packages.filter(p=>names.includes(p.name)).map(p=>({name:p.name,version:p.version,source:p.source,manifest:p.manifest_path}));
      assert.deepEqual(resolved,runtimePackage.resolved);break;
    }
    case 'typescript':
      toolchain=await run('toolchain','node',['--version']);
      assert.equal(source.kind,'workspace');
      assert.equal(toolchain.trim(),baseline.toolchain,'Retained native SQLite addon requires the recorded Node ABI');
      await typeScriptResolution(source,runtimePackage);
      await run('build','npm',['run','build']);break;
    case 'python':
      toolchain=await run('toolchain',python,['--version']);
      assert.equal(runtimePackage?.kind,'python-wheel');
      await run('runtime-install',path.join(app,'.venv/bin/python'),['-m','pip','install','--no-index','--no-deps','--force-reinstall',runtimePackage.archive]);
      await run('build',path.join(app,'.venv/bin/python'),['-m','compileall','-q','app']);break;
    case 'go':
      toolchain = await run('toolchain', 'go', ['version']);
      await run('resolve', 'go', ['mod', 'tidy']);
      await run('build', 'go', ['build', '-o', path.join(directory(language), 'order'), './src']);
      break;
    case 'dotnet': {
      toolchain=await run('toolchain',dotnet,['--version']);
      assert.equal(runtimePackage?.kind,'nuget-workspace');
      const work=path.dirname(path.dirname(runtimePackage.archives[0].archive));env.NUGET_PACKAGES=path.join(work,'nuget');
      await run('restore',dotnet,['restore','-m:1','--source',path.join(work,'feed'),'--ignore-failed-sources','-p:NuGetAudit=false']);
      await run('build',dotnet,['build','--no-restore','-p:UseSharedCompilation=false']);break;
    }
    case 'swift':
      toolchain=await run('toolchain','swift',['--version']);
      await run('build','swift',['build','--disable-sandbox','--skip-update']);break;
  }

  const manifestPaths = {
    java: ['java-lib-core/lib/pom.xml', 'java-app-console/pom.xml'],
    rust: ['rust-lib-core/lib/Cargo.toml', 'rust-app-console/Cargo.toml', 'rust-app-console/Cargo.lock'],
    typescript: ['typescript-app-console/package.json', 'typescript-app-console/package-lock.json'],
    python: ['python-app-console/pyproject.toml'],
    go: ['golang-lib-core/go.mod', 'golang-app-console/go.mod', 'golang-app-console/go.sum'],
    dotnet: ['dotnet-app-console/order-workflow-service-console.csproj', 'dotnet-app-console/obj/project.assets.json'],
    swift: ['swift-app-console/Package.swift', 'swift-app-console/Package.resolved'],
  }[language];
  const manifests = {};
  for (const file of manifestPaths) manifests[file] = digest(fs.readFileSync(path.join(directory(language), file)));
  if (language === 'python') await run('resolved-dependencies', path.join(app, '.venv/bin/python'), ['-m', 'pip', 'freeze']);
  let runtimeResolution;
  if(language==='java'&&source.kind==='workspace')runtimeResolution=await javaResolution(runtimePackage);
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
  const built={status: 'PASS', toolchain: toolchain.trim(), manifests,inputs:suiteInputs(),executionFiles:executionFiles(language),
    suite, applicationSources: originalFiles(path.join(applicationFixtures, language)), runtimeSource: source, runtimeResolution, runtimePackage,
    qualification: qualification(source), goWork: env.GOWORK};
  write(path.join(directory(language),'stress-build.json'),built);
  write(path.join(directory(language),`stress-build-${Date.now()}.json`),built);
}

async function javaResolution(metadata){
 const jar=path.join(application('java'),'target/order-workflow-service-0.0.1-SNAPSHOT.jar');
 const result=JSON.parse(await command('java-runtime-resolution',python,['-c','import json,sys,zipfile,hashlib;z=zipfile.ZipFile(sys.argv[1]);m=json.load(open(sys.argv[2]));print(json.dumps({"classes":{name:hashlib.sha256(z.read(name)).hexdigest() for name in m["classes"]}}))',jar,javaPackageFile],application('java')));assert.deepEqual(result.classes,metadata.classes,'Executable must contain the patched JDBC classes');assert.equal(digest(fs.readFileSync(metadata.archive)),metadata.archiveSha256);return {kind:'java-jdbc-workspace',archiveSha256:metadata.archiveSha256,...result};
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
    case 'java': return ['java', ['-jar', 'target/order-workflow-service-0.0.1-SNAPSHOT.jar', `--phase=${phase}`, `--teaql.datasource.url=jdbc:sqlite:${database}`]];
    case 'rust': return [path.join(dir, 'target/debug/order-workflow-service-core-workspace'), [phase]];
    case 'typescript': return ['node', ['-r', 'ts-node/register', 'src/main.ts', phase]];
    case 'python': return [path.join(app, '.venv/bin/python'), ['-m', 'app.main', phase]];
    case 'go': return [path.join(dir, 'order'), [phase]];
    case 'dotnet': return [dotnet, ['bin/Debug/net8.0/order-workflow-service-console.dll', phase]];
    case 'swift': return [path.join(app, '.build/debug/TeaQLConsole'), [phase]];
  }
}

function verifyGeneratedFiles(language) {
  const dir=directory(language);
  const originals=JSON.parse(fs.readFileSync(path.join(dir,'generated-files.json')));
  const editable=/-app-console\/(src\/main\.(rs|go|ts)|app\/main\.py|Program\.cs|Sources\/TeaQLConsole\/main\.swift|src\/main\/java\/com\/example\/orderworkflowservice\/App\.java|go\.mod|Cargo\.toml)$/;
  const guide=path.join(appPath(language),'AGENTS.md');
  if(!fs.existsSync(guide)) throw new Error(`Missing generated application guide: ${language}`);
  for(const [file,hash] of Object.entries(originals))assert(digest(fs.readFileSync(path.join(dir,file)))===hash||editable.test(file),`Generated library changed: ${file}`);
  return {status:'PASS',applicationGuideSha256:digest(fs.readFileSync(guide)),mode:'local-generator',files:originals};
}
const appPath=application;

async function verify(language) {
  const dir=directory(language), app=application(language);
  write(path.join(dir,'stress-verification.json'),{status:'RUNNING'});
  const built=JSON.parse(fs.readFileSync(path.join(dir,'stress-build.json')));
  assert.equal(built.status,'PASS','Build must pass first');
  assert.equal(built.suite,'order-stress');
  assert.deepEqual(built.inputs,suiteInputs(),'Model, fixture or validation changed after build');
  assert.deepEqual(built.executionFiles,executionFiles(language),'Executable changed after build');
  for(const [file,hash] of Object.entries(built.manifests)) assert.equal(digest(fs.readFileSync(path.join(dir,file))),hash,`Dependency manifest changed: ${file}`);
  assert.deepEqual(built.applicationSources,originalFiles(path.join(applicationFixtures,language)),'Example source changed after build');
  const source=await runtimeSource(language);
  assertSameRuntimeSource(built.runtimeSource,source);
  if(language==='java'&&source.kind==='workspace')assert.deepEqual(await javaResolution(built.runtimePackage),built.runtimeResolution);
  if(language==='typescript') assert.deepEqual(await typeScriptResolution(source,built.runtimePackage),built.runtimeResolution);
  if(extraRuntimes[language]) assert.deepEqual(await verifyExtraRuntime({language,metadata:built.runtimePackage,app,dir,command,python,site}),built.runtimeResolution);
  const generatedFiles=verifyGeneratedFiles(language);
  const env={...environment(language)};if(language==='go')env.GOWORK=built.goWork;
  const result=await verifyOrderStress({language,dir,fixtures,command,launch,app,env,python,profile:option('--profile','soak')});
  assertSameRuntimeSource(source,await runtimeSource(language));
  const receipt={...result,suite:'order-stress',provider:'SQLite',runtimeSource:source,qualification:qualification(source),generatedFiles,inputs:suiteInputs(),executionFiles:built.executionFiles,
    logs:ledger.filter(r=>r.label.startsWith(language+'-')).map(r=>({...r,sha256:digest(fs.readFileSync(path.join(output,r.log)))}))};
  write(path.join(dir,'stress-verification.json'),receipt);
  // Preserve every attempt before a later workspace build or repair can replace the latest summary.
  write(path.join(dir,`stress-verification-${Date.now()}.json`),receipt);
  if(receipt.status!=='PASS')throw new Error(receipt.errors.join('; '));
}

async function processLanguage(language) {
  try {
    if (stage === 'build' || stage === 'all') await build(language);
    if (stage === 'verify' || stage === 'all') await verify(language);
    console.log(`PASS ${language} ${stage}`);
  } catch (error) {
    fs.mkdirSync(directory(language),{recursive:true});
    write(path.join(directory(language),`stress-failure-${stage}-${Date.now()}.json`),{status:'FAIL',error:error.message});
    for (const file of ['stress-build.json','stress-verification.json']) {
      const p=path.join(directory(language),file);
      if(fs.existsSync(p) && JSON.parse(fs.readFileSync(p)).status==='RUNNING') write(p,{status:'FAIL',error:error.message});
    }
    console.error(`FAIL ${language}: ${error.message}`); process.exitCode=1;
  }
}
if(stage==='verify')await Promise.all(selected.map(processLanguage));else for(const language of selected)await processLanguage(language);
console.log(`Evidence: ${output}`);
