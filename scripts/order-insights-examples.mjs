import assert from 'node:assert/strict';
import {verifyOrderInsights,insightCases} from './order-insights.mjs';
import {verifyOrderPages,pageCases} from './order-pages.mjs';
import {verifyOrderP1, p1Cases} from './order-p1.mjs';
import {verifyOrderCompletion, completionCases} from './order-completion.mjs';
import {orderCases, auditReasons, checkOrderReport, parseOrderReport, assertOrderSnapshots} from './order-evidence.mjs';
import {verifyExtraRuntime} from './school-extra-runtimes.mjs';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sourceFingerprint, assertGoResolution, assertSameRuntimeSource, qualification, assertTypeScriptResolution, typeScriptPackageFingerprint} from './school-runtime-source.mjs';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtures = path.join(site, 'static/examples/order');
const applicationFixtures = path.join(fixtures, 'p2-insights/native');
const args = process.argv.slice(2);
const languages = ['java', 'rust', 'typescript', 'python', 'go', 'dotnet', 'swift'];
const allowed = ['--language','--output','--stage','--cache-dir',...['go','typescript','python','rust','dotnet'].map(l=>`--${l}-runtime`)];
if (args.includes('--help')) { console.log('Usage: node scripts/order-insights-examples.mjs [--language java,rust,typescript,python,go,dotnet,swift] [--stage build|verify] [--output EXISTING_GENERATED_DIRECTORY] [--cache-dir PATH] [--<language>-runtime CHECKOUT]'); process.exit(0); }
for (let i=0;i<args.length;i+=2) if (!allowed.includes(args[i]) || !args[i+1] || args[i+1].startsWith('--')) throw new Error(`Invalid option ${args[i]}`);
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name)+1] : fallback;
const selected = option('--language',languages.join(',')).split(',');
const stage = option('--stage','verify');
if (['all','generate'].includes(stage)) throw new Error('This local-evidence stage reuses the exact-model generated workspace; use --stage build or verify.');
if (new Set(selected).size !== selected.length || !selected.every(l=>languages.includes(l)) || !['build','verify'].includes(stage)) throw new Error('Invalid language or stage');
const suite = 'order-insights';
const output = path.resolve(option('--output',path.join(site,'artifacts/order',new Date().toISOString().replaceAll(':','-'))));
const cache = path.resolve(option('--cache-dir',output));
const goRuntime = option('--go-runtime',null), typescriptRuntime = option('--typescript-runtime',null);
const extraRuntimes = Object.fromEntries(['python','rust','dotnet'].map(l=>[l,option(`--${l}-runtime`,null)]));
for (const l of ['go','typescript','python','rust','dotnet']) if(option(`--${l}-runtime`,null) && !selected.includes(l)) throw new Error(`--${l}-runtime requires selected language`);
const cli = process.env.TEAQL_CLI || 'cargo-teaql';
const python = process.env.PYTHON || 'python3';
const dotnet = process.env.DOTNET || 'dotnet';
const key = language => language === 'go' ? 'golang' : language;
const directory = language => path.join(output,key(language));
const application = language => path.join(directory(language),`${key(language)}-app-console`);
const digest = data => createHash('sha256').update(data).digest('hex');
const write = (file,data) => fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
fs.mkdirSync(output,{recursive:true});
const ledger = [];
const ledgerFile = path.join(output,`insights-commands-${stage}-${Date.now()}.json`);
async function command(label, executable, argv, cwd = output, env = {}) {
  const log = path.join(output, `insights-${label}-${Date.now()}.log`);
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

function suiteInputs() {
  return Object.fromEntries(['model.xml','fixture.json','expectations.json','check_database.py','p1/scenario-catalog.json','p1/check_database.py','p1/AGENTS.md','p1-complete/scenario-catalog.json','p1-complete/check_database.py','p1-complete/AGENTS.md','p2-pages/AGENTS.md','p2-pages/fixture.json','p2-pages/scenario-catalog.json','p2-pages/check_page.py','p2-insights/AGENTS.md','p2-insights/fixture.json','p2-insights/scenario-catalog.json','p2-insights/check_database.py','p2-insights/check_insights.py']
    .map(file=>['static/examples/order/'+file,digest(fs.readFileSync(path.join(fixtures,file)))])
    .concat(['order-insights-examples.mjs','order-pages.mjs','order-insights.mjs','order-completion.mjs','order-p1.mjs','order-evidence.mjs','school-extra-runtimes.mjs','school-runtime-source.mjs','school-typescript-resolution.mjs','school-runtime-archive.py']
      .map(file=>['scripts/'+file,digest(fs.readFileSync(path.join(site,'scripts',file)))])));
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
    const text = fs.readFileSync(entry, 'utf8');
    const hook = 'OrderCheck.run(properties.getProperty("phase"), context);';
    if (!text.includes(hook)) {
      const marker = '// Add your CLI logic here, using Q/E and context.';
      if (text.split(marker).length !== 2) throw new Error('Java console integration point changed; review the new template');
      fs.writeFileSync(entry, text.replace(marker, hook));
    }
    const wired = fs.readFileSync(entry, 'utf8');
    if (!wired.includes('if (!"worker".equals(properties.getProperty("phase")))'))
      fs.writeFileSync(entry, wired.replace('context.ensureSchema();', 'if (!"worker".equals(properties.getProperty("phase"))) context.ensureSchema();'));
  } else {
    const destination = path.join(app, entries[language]);
    fs.copyFileSync(path.join(applicationFixtures, language, path.basename(destination)), destination);
  }
  // Retain upstream guides; provide the maintained fixture contract alongside them.
  fs.copyFileSync(path.join(fixtures, 'AGENTS.md'), path.join(app, 'ORDER-EXAMPLE-AGENTS.md'));
  if (language === 'rust') {
    const manifest = path.join(app, 'Cargo.toml');
    const contents = fs.readFileSync(manifest, 'utf8');
    if (!/^serde_json\s*=/m.test(contents)) fs.appendFileSync(manifest, '\nserde_json = "1"\n');
    if (!/^teaql-runtime\s*=/m.test(contents)) fs.appendFileSync(manifest, '\nteaql-runtime = "5.0.7"\nasync-trait = "0.1"\n');
  }
}

function applyGeneratorSupplement(language) {
  const root=path.join(fixtures,'generator-supplement');
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
  assert.equal(digest(fs.readFileSync(path.join(output,'model.xml'))),manifest.modelSha256,'Supplement requires the exact evaluated Order model');
  const applied={qualification:manifest.qualification,generatorCommit:manifest.generatorCommit,files:{}};
  for(const [file,entry] of Object.entries(manifest.files)) {
    if(!file.startsWith(key(language)+'/')) continue;
    const from=path.join(root,file),to=path.join(output,file);
    assert.equal(digest(fs.readFileSync(from)),entry.sha256,'Generated supplement changed');
    const actual=fs.existsSync(to)?digest(fs.readFileSync(to)):null;
    assert(actual===entry.publishedSha256 || actual===entry.sha256,`Generator output changed; regenerate the reviewed supplement: ${file}`);
    fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);applied.files[file]=entry;
  }
  write(path.join(directory(language),'generator-supplement.json'),applied);
}

const environment = language => ({
  CARGO_TARGET_DIR: path.join(directory(language), 'target'),
  GOWORK: 'off',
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
  write(path.join(directory(language), 'insights-build.json'), {status: 'RUNNING'});
  write(path.join(directory(language), 'insights-verification.json'), {status: 'NOT RUN', reason: 'Build restarted'});
  applyGeneratorSupplement(language);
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
  const baseline=JSON.parse(fs.readFileSync(path.join(fixtures,'p2-pages/evidence/native-sqlite-2026-10-27.json'))).runtimes[language].build;
  if(language!=="dotnet")assertSameRuntimeSource(source,baseline.runtimeSource);
  else {assert.equal(source.kind,"workspace");assert.equal(source.commit,baseline.runtimeSource.commit);}
  let toolchain, runtimePackage=baseline.runtimePackage;
  if(runtimePackage)for(const item of runtimePackage.archives||[runtimePackage])if(item.archive)assert.equal(digest(fs.readFileSync(item.archive)),item.archiveSha256,'Retained runtime archive changed');
  switch (language) {
    case 'java':
      toolchain = await run('toolchain', 'java', ['-version']);
      await run('library', 'mvn', ['-o','-B', `-Dmaven.repo.local=${path.join(cache, 'maven-repository')}`, 'install', '-DskipTests'], path.join(directory(language), 'java-lib-core/lib'));
      await run('build', 'mvn', ['-o','-B', `-Dmaven.repo.local=${path.join(cache, 'maven-repository')}`, 'package', '-DskipTests']);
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
      await run('runtime-install-package','npm',['install','--offline','--ignore-scripts','--no-save','--package-lock=false','--no-audit','--no-fund',`teaql-ts@file:${runtimePackage.archive}`]);
      await run('sqlite-native-build','npm',['rebuild','better-sqlite3','--offline','--build-from-source']);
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
      const previousWork=path.dirname(path.dirname(runtimePackage.archives[0].archive));
      const work=fs.mkdtempSync(path.join(directory(language),'runtime-insights-')),feed=path.join(work,'feed');fs.mkdirSync(feed);
      // Repack the repaired runtime offline. Keep the old feed/cache immutable.
      for(const name of ['TeaQL.Core','TeaQL.DataService','TeaQL.Sql','TeaQL.Runtime','TeaQL.Provider.Sqlite'])
        await run('runtime-pack-'+name,dotnet,['pack',path.join(source.path,'src',name,name+'.csproj'),'--no-restore','-m:1','-o',feed,'-p:UseSharedCompilation=false','-p:NuGetAudit=false']);
      env.NUGET_PACKAGES=path.join(work,'nuget');
      fs.cpSync(path.join(previousWork,'nuget'),env.NUGET_PACKAGES,{recursive:true});
      for(const item of fs.readdirSync(env.NUGET_PACKAGES))if(item.startsWith('teaql.'))fs.rmSync(path.join(env.NUGET_PACKAGES,item),{recursive:true,force:true});
      runtimePackage={kind:'nuget-workspace',archives:fs.readdirSync(feed).filter(f=>f.endsWith('.nupkg')).sort().map(f=>({archive:path.join(feed,f),archiveSha256:digest(fs.readFileSync(path.join(feed,f)))}))};
      await run('restore',dotnet,['restore','-m:1','--source',feed,'--ignore-failed-sources','-p:NuGetAudit=false']);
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
  write(path.join(directory(language),'insights-build.json'),built);
  write(path.join(directory(language),`insights-build-${Date.now()}.json`),built);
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
  const guideRepairs=[];
  const supplement=JSON.parse(fs.readFileSync(path.join(dir,'generator-supplement.json')));
  for(const [file,hash] of Object.entries(originals)) {
    const actual=digest(fs.readFileSync(path.join(dir,file)));
    if(actual===hash || editable.test(file)) continue;
    const repair=supplement.files[key(language)+'/'+file];
    if(repair && repair.publishedSha256===hash && repair.sha256===actual) {
      guideRepairs.push({path:file,publishedSha256:hash,workspaceSha256:actual,qualification:'generator-workspace-pending-deployment'});
      continue;
    }
    throw new Error(`Generated library or protected file changed: ${file}`);
  }
  return {status:'PASS',applicationGuideSha256:digest(fs.readFileSync(guide)),guideRepairs,supplement};
}
const appPath=application;

async function verify(language) {
  const dir=directory(language), app=application(language);
  write(path.join(dir,'insights-verification.json'),{status:'RUNNING'});
  const built=JSON.parse(fs.readFileSync(path.join(dir,'insights-build.json')));
  assert.equal(built.status,'PASS','Build must pass first');
  assert.equal(built.suite,'order-insights');
  assert.deepEqual(built.inputs,suiteInputs(),'Model, fixture or validation changed after build');
  assert.deepEqual(built.executionFiles,executionFiles(language),'Executable changed after build');
  for(const [file,hash] of Object.entries(built.manifests)) assert.equal(digest(fs.readFileSync(path.join(dir,file))),hash,`Dependency manifest changed: ${file}`);
  assert.deepEqual(built.applicationSources,originalFiles(path.join(applicationFixtures,language)),'Example source changed after build');
  const source=await runtimeSource(language);
  assertSameRuntimeSource(built.runtimeSource,source);
  if(language==='typescript') assert.deepEqual(await typeScriptResolution(source,built.runtimePackage),built.runtimeResolution);
  if(extraRuntimes[language]) assert.deepEqual(await verifyExtraRuntime({language,metadata:built.runtimePackage,app,dir,command,python,site}),built.runtimeResolution);
  const generatedFiles=verifyGeneratedFiles(language);
  const database=path.join(dir,`order-${Date.now()}.sqlite`);
  const env={...environment(language),ORDER_DATABASE:database,ORDER_FIXTURE:path.join(fixtures,'fixture.json'),
    ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${database}`:database};
  if(language==='go') env.GOWORK=built.goWork;
  const fixture=JSON.parse(fs.readFileSync(env.ORDER_FIXTURE));
  const expectations=JSON.parse(fs.readFileSync(path.join(fixtures,'expectations.json')));
  const cases=Object.fromEntries([...orderCases,...p1Cases,...completionCases,...pageCases,...insightCases].map(id=>[id,{status:'NOT RUN'}]));
  const checkpoints=[], errors=[];
  const native=async(phase,db=database)=>{
    const [exe,argv]=launch(language,phase,db);
    const log=await command(`${language}-${phase}`,exe,argv,app,{...env,ORDER_DATABASE:db,
      ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${db}`:db});
    if(!log.includes(`ORDER_OK phase=${phase}`)) throw new Error(`Missing native completion: ${phase}`);
    const reason=phase==='seed'?auditReasons.seed:phase==='draft-edit'?auditReasons.edit:null;
    if(reason && (!log.includes(reason) || !log.includes('auditReason'))) throw new Error(`Missing provider audit evidence: ${phase}`);
    return log;
  };
  const snapshot=async(phase,db=database)=>{
    const state=JSON.parse(await command(`${language}-database-${phase}`,python,[path.join(fixtures,'check_database.py'),db,phase,env.ORDER_FIXTURE]));
    checkpoints.push({phase,database:path.basename(db),snapshot:state}); return state;
  };
  let current, seeded, rollbackControl;
  try {
    await native('bootstrap'); current=await snapshot('bootstrap');
    await native('bootstrap'); const second=await snapshot('bootstrap'); assertOrderSnapshots(current,second,'unchanged');
    await native('seed'); current=seeded=await snapshot('seed');
  } catch(error) { errors.push(error.message); }
  if(seeded) {
    // A real provider rollback control is part of the draft-edit acceptance gate.
    const rollbackDb=path.join(dir,`rollback-${Date.now()}.sqlite`);
    try {
      await command(`${language}-clone-rollback`,python,['-c',
        'import sqlite3,sys; from pathlib import Path; source=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True); target=sqlite3.connect(sys.argv[2]); source.backup(target); target.close(); source.close()',database,rollbackDb]);
      const log=await native('rollback-probe',rollbackDb);
      const result=parseOrderReport(log,'rollback-probe');
      assert.equal(result.rejected,true);
      assert.match(result.reason,/ConcurrentModifyException|version|optimistic|conflict|stale|authoritative persisted state/i);
      assert(!/busy|locked|timeout/i.test(result.reason),'Provider contention is not an optimistic conflict');
      const text=log.slice(log.indexOf('ORDER_GRAPH_ATTEMPT')).replaceAll('\\"','"');
      const rootWrite=text.search(/UPDATE\s+["`]?customer_order_data["`]?\s/i);
      const childWrite=text.search(/UPDATE\s+["`]?order_item_data["`]?\s/i);
      assert(rootWrite>=0 && childWrite>rootWrite,'Must observe order UPDATE before stale item UPDATE');
      const after=await snapshot('rollback-probe',rollbackDb); assertOrderSnapshots(seeded,after,'rollback');
      rollbackControl={status:'PASS',result,database:path.basename(rollbackDb)};
    } catch(error) { rollbackControl={status:'FAIL',error:error.message}; errors.push(`rollback control: ${error.message}`); }
    const insights=await verifyOrderInsights({language,dir,fixtures,command,launch,app,env,python});
    Object.assign(cases,insights.cases);checkpoints.push(...insights.checkpoints);errors.push(...insights.errors);
    const pages=await verifyOrderPages({language,dir,fixtures,command,launch,app,env,python});
    Object.assign(cases,pages.cases);checkpoints.push(...pages.checkpoints);errors.push(...pages.errors);
    const complete=await verifyOrderCompletion({language,dir,fixtures,seeded,database,command,launch,app,env,python});
    Object.assign(cases,complete.cases);checkpoints.push(...complete.checkpoints);errors.push(...complete.errors);
    const p1 = await verifyOrderP1({language,dir,fixtures,seeded,database,fixture,command,launch,app,env,python,native});
    Object.assign(cases,p1.cases);checkpoints.push(...p1.checkpoints);errors.push(...p1.errors);
    let edited=false;
    for(const scenario of ['draft-graph','note-value','note-null','note-not-loaded','note-empty','invalid-quantity','draft-edit','restart-readback']) {
      const entry={status:'FAIL'}; cases[scenario]=entry;
      try {
        const log=await native(scenario);
        entry.result=checkOrderReport(log,scenario,fixture,expectations);
        const after=await snapshot(scenario==='draft-edit'||edited?'edited':'seed');
        assertOrderSnapshots(current,after,scenario==='draft-edit'?'edit':'unchanged');
        current=after;
        if(scenario==='draft-edit') { edited=true; assert.equal(rollbackControl.status,'PASS','Atomic rollback control must pass'); }
        entry.status='PASS';
      } catch(error) { entry.error=error.message; errors.push(`${scenario}: ${error.message}`); }
    }
  }
  assertSameRuntimeSource(source,await runtimeSource(language));
  if(language==='typescript') await typeScriptResolution(source,built.runtimePackage);
  const passed=Object.values(cases).filter(c=>c.status==='PASS').length;
  const receipt={status:errors.length?'FAIL':'PASS',provider:'SQLite',suite:'order-insights',passed,total:orderCases.length+p1Cases.length+completionCases.length+pageCases.length+insightCases.length,
    database:path.basename(database),cases,rollbackControl,checkpoints,errors,generatedFiles,runtimeSource:source,qualification:qualification(source),
    inputs:suiteInputs(),executionFiles:built.executionFiles,
    logs:ledger.filter(r=>r.label.startsWith(language+'-')).map(r=>({...r,sha256:digest(fs.readFileSync(path.join(output,r.log)))}))};
  write(path.join(dir,'insights-verification.json'),receipt);
  // Preserve every attempt before a later workspace build or repair can replace the latest summary.
  write(path.join(dir,`insights-verification-${Date.now()}.json`),receipt);
  if(errors.length) throw new Error(errors.join('; '));
}

for (const language of selected) {
  try {
    if (stage === 'build' || stage === 'all') await build(language);
    if (stage === 'verify' || stage === 'all') await verify(language);
    console.log(`PASS ${language} ${stage}`);
  } catch (error) {
    fs.mkdirSync(directory(language),{recursive:true});
    write(path.join(directory(language),`insights-failure-${stage}-${Date.now()}.json`),{status:'FAIL',error:error.message});
    for (const file of ['insights-build.json','insights-verification.json']) {
      const p=path.join(directory(language),file);
      if(fs.existsSync(p) && JSON.parse(fs.readFileSync(p)).status==='RUNNING') write(p,{status:'FAIL',error:error.message});
    }
    console.error(`FAIL ${language}: ${error.message}`); process.exitCode=1;
  }
}
console.log(`Evidence: ${output}`);
