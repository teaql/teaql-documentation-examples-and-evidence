/** Editorial/source-excerpt guard. No generation, native execution or receipt mutation. */
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
const root=path.resolve(import.meta.dirname,'..'),languages=['java','rust','typescript','python','go','dotnet','swift'];
const receipt=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/p2-insights/evidence/native-sqlite-2026-10-27.json')));
const firstFlowReceipt=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/evidence/native-sqlite-2026-10-27.json')));
const isolationReceipt=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/p2-isolation/evidence/native-sqlite-2026-10-27.json')));
const read=file=>fs.readFileSync(path.join(root,file),'utf8'),hash=bytes=>createHash('sha256').update(bytes).digest('hex'),normalized=code=>code.trim().split('\n').map(line=>line.trim()).join('\n');
const sidebars=JSON.stringify(createRequire(import.meta.url)('../sidebars.js'));
const coverage=read('docs/reference/seven-language-doc-coverage.md'),overview=read('docs/languages/overview.md');let excerpts=0;
assert(!/native Order execution is not yet recorded/.test(overview),'Outdated Order execution claim');
for(const language of languages){
 const tutorial=read(`docs/languages/${language}/order-tutorial.md`),debugging=read(`docs/languages/${language}/debugging.md`);
 assert(sidebars.includes(`languages/${language}/order-tutorial`),`Missing sidebar entry: ${language}`);
 assert(coverage.includes(`/docs/languages/${language}-order-tutorial`),`Missing coverage row: ${language}`);
 assert(overview.includes(`/docs/languages/${language}-order-tutorial`),`Missing overview entry: ${language}`);
 for(const anchor of ['prepare','run','read','write','api','troubleshoot'])assert(tutorial.includes(`{#${anchor}}`),`Missing tutorial step ${language}/${anchor}`);
 if(language==='java'){
  const base='static/examples/order/java-first-run',first=JSON.parse(read(`${base}/evidence/first-run-2026-11-14.json`));
  assert(tutorial.includes('pathname:///examples/order/java-first-run/order-java-first-run.zip')&&tutorial.includes('pathname:///examples/order/java-first-run/SHA256SUMS')&&tutorial.includes('bash order.sh build'),'Java stable source download/checksum/build path required');
  assert(tutorial.includes('1.555-RELEASE')&&tutorial.includes('{#first-run-evidence}'),'Pinned Java first-run authority required');
  assert.equal(first.status,'PASS');assert.equal(first.runtime,'1.555-RELEASE');assert.equal(first.qualification,'published-runtime');assert.equal(first.build.successCount,2);
  assert.deepEqual(first.sourceFiles,JSON.parse(read(`${base}/source-sha256.json`)));
  for(const [file,expected]of Object.entries(first.sourceFiles))assert.equal(hash(fs.readFileSync(path.join(root,base,'source',file))),expected,`Java first-run input drift: ${file}`);
  for(const [file,key]of [['order-java-first-run.zip','archiveSha256'],['verify.py','verificationRunnerSha256'],['package.py','packagerSha256']])assert.equal(hash(fs.readFileSync(path.join(root,base,file))),first[key],`Java first-run artifact drift: ${file}`);
  assert.equal(first.sourceFiles['application/src/main/java/com/example/orderworkflowservice/OrderCheck.java'],receipt.inputs['static/examples/order/p2-insights/native/java/OrderCheck.java']);
  for(const file of ['model.xml','fixture.json','expectations.json','check_database.py'])assert.equal(first.sourceFiles[file],hash(fs.readFileSync(path.join(root,'static/examples/order',file))),`Java fixture drift: ${file}`);
  for(const [phase,total]of [['seed',3850],['edited',5100]])assert.equal(first.databaseChecks[phase].orders.find(o=>o.order_number==='ORD-2026-1001').total_minor,total);
 }else if(language==='rust'){
  const base='static/examples/order/rust-first-run',first=JSON.parse(read(`${base}/evidence/first-run-2026-11-14.json`));
  for(const name of ['order-rust-first-run.zip','SHA256SUMS'])assert(tutorial.includes(`pathname:///examples/order/rust-first-run/${name}`),'Rust stable download/checksum path required');
  assert(tutorial.includes('bash order.sh build')&&tutorial.includes('5.0.7')&&tutorial.includes('1.97.1')&&tutorial.includes('{#first-run-evidence}'),'Rust pinned bootstrap and authority required');
  assert.equal(first.status,'PASS');assert.equal(first.runtime,'5.0.7');assert.equal(first.qualification,'published-runtime');assert.equal(first.build.locked,true);
  assert.equal(firstFlowReceipt.runtimes.rust.verification.qualification,'published-runtime');
  assert.deepEqual(first.sourceFiles,JSON.parse(read(`${base}/source-sha256.json`)));
  for(const [file,expected]of Object.entries(first.sourceFiles))assert.equal(hash(fs.readFileSync(path.join(root,base,'source',file))),expected,`Rust first-run input drift: ${file}`);
  for(const [file,key]of [['order-rust-first-run.zip','archiveSha256'],['verify.py','verificationRunnerSha256'],['package.py','packagerSha256']])assert.equal(hash(fs.readFileSync(path.join(root,base,file))),first[key],`Rust first-run artifact drift: ${file}`);
  assert.equal(first.sourceFiles['rust-app-console/src/main.rs'],firstFlowReceipt.inputs['static/examples/order/native/rust/main.rs']);
  for(const file of ['model.xml','fixture.json','expectations.json','check_database.py'])assert.equal(first.sourceFiles[file],hash(fs.readFileSync(path.join(root,'static/examples/order',file))),`Rust fixture drift: ${file}`);
  for(const [phase,total]of [['seed',3850],['edited',5100]])assert.equal(first.databaseChecks[phase].orders.find(o=>o.order_number==='ORD-2026-1001').total_minor,total);
 }else if(language==='typescript'){
  const base='static/examples/order/typescript-first-run',first=JSON.parse(read(`${base}/evidence/first-run-2026-11-15.json`));
  for(const name of ['order-typescript-first-run.zip','SHA256SUMS'])assert(tutorial.includes(`pathname:///examples/order/typescript-first-run/${name}`),'TypeScript stable download/checksum path required');
  assert(tutorial.includes('bash order.sh build')&&tutorial.includes('0.3.1')&&tutorial.includes('22.23.4')&&tutorial.includes('{#first-run-evidence}'),'TypeScript pinned bootstrap and authority required');
  assert.equal(first.status,'PASS');assert.equal(first.runtime,'0.3.1');assert.equal(first.qualification,'published-runtime');assert.equal(first.build.lockedInstall,true);
  assert.equal(first.build.toolchain['node-version'],'v22.23.4');assert.equal(first.runtimeResolution.name,'@teaql/teaql');assert.equal(first.runtimeResolution.version,'0.3.1');
  assert.equal(firstFlowReceipt.runtimes.typescript.verification.qualification,'published-runtime');
  assert.deepEqual(first.sourceFiles,JSON.parse(read(`${base}/source-sha256.json`)));
  for(const [file,expected]of Object.entries(first.sourceFiles))assert.equal(hash(fs.readFileSync(path.join(root,base,'source',file))),expected,`TypeScript first-run input drift: ${file}`);
  for(const [file,key]of [['order-typescript-first-run.zip','archiveSha256'],['verify.py','verificationRunnerSha256'],['package.py','packagerSha256']])assert.equal(hash(fs.readFileSync(path.join(root,base,file))),first[key],`TypeScript first-run artifact drift: ${file}`);
  assert.equal(first.sourceFiles['src/main.ts'],firstFlowReceipt.inputs['static/examples/order/native/typescript/main.ts']);
  assert.equal(first.build.lockfileSha256,first.sourceFiles['package-lock.json']);
  assert.equal(JSON.parse(read(`${base}/source/package.json`)).dependencies['teaql-ts'],'npm:@teaql/teaql@0.3.1');
  for(const [file,expected]of Object.entries(JSON.parse(read(`${base}/source/provenance.json`)).copiedInputs))assert.equal(first.sourceFiles[file],expected,`TypeScript copied input drift: ${file}`);
  for(const file of ['model.xml','fixture.json','expectations.json','check_database.py'])assert.equal(first.sourceFiles[file],hash(fs.readFileSync(path.join(root,'static/examples/order',file))),`TypeScript fixture drift: ${file}`);
  for(const [phase,total]of [['seed',3850],['edited',5100]])assert.equal(first.databaseChecks[phase].orders.find(o=>o.order_number==='ORD-2026-1001').total_minor,total);
  assert.equal(first.guards.existingDatabaseInitRefusedWithoutChange,true);assert.equal(first.guards.missingDatabaseReadRefusedWithoutCreation,true);
 }else assert(tutorial.includes('retained built')&&tutorial.includes('not a clean-machine bootstrap'),'Retained artifact prerequisite must be explicit');
 assert(tutorial.includes('3850')&&tutorial.includes('5100'),'First-edit expected results required');
 assert(debugging.includes('{#order-troubleshooting}')&&debugging.includes('What to inspect'),'Native diagnosis table required');
 for(const file of ['index.md','quick-start.md','scenarios.md'])assert(read(`docs/languages/${language}/${file}`).includes(`/docs/languages/${language}-order-tutorial`),`Missing teaching-path link: ${language}/${file}`);
 assert(tutorial.includes('RELEASE PENDING')||language==='swift'&&tutorial.includes('published Swift 0.3.1'),'Qualification required');
 const matches=[...tutorial.matchAll(/<!-- order-excerpt: ([^\n]+) -->\n```[^\n]+\n([\s\S]*?)\n```/g)];assert.equal(matches.length,3,`Read/write/page excerpts required: ${language}`);
 for(const [,source,code]of matches){const originalFirstFlow=(language==='rust'&&source==='static/examples/order/native/rust/main.rs')||(language==='typescript'&&source==='static/examples/order/native/typescript/main.ts');assert(originalFirstFlow||source.startsWith(`static/examples/order/p2-insights/native/${language}/`));const bytes=fs.readFileSync(path.join(root,source));assert.equal(hash(bytes),(originalFirstFlow?firstFlowReceipt:receipt).inputs[source],`Retained example drift: ${source}`);assert(normalized(bytes.toString()).includes(normalized(code)),`Excerpt is not a contiguous retained application fragment: ${source}`);excerpts++;}

 const advanced=read(`docs/languages/${language}/advanced/order-mutations.md`);
 assert(sidebars.includes(`languages/${language}/advanced/order-mutations`),`Missing advanced sidebar entry: ${language}`);
 for(const anchor of ['prepare','deletion','transitions','conflicts','evidence'])assert(advanced.includes(`{#${anchor}}`),`Missing mutation recipe ${language}/${anchor}`);
 for(const anchor of ['deletion','transitions','conflicts'])assert(coverage.includes(`/docs/languages/${language}-order-mutations#${anchor}`),`Missing advanced coverage cell: ${language}/${anchor}`);
 assert(tutorial.includes(`/docs/languages/${language}-order-mutations`)&&debugging.includes(`/docs/languages/${language}-order-mutations`),'Advanced reader/recovery navigation required');
 assert(advanced.includes('3850')&&advanced.includes('2500')&&advanced.includes('version -2')&&advanced.includes('observedVersion'),'Removal/state version expectations required');
 assert(advanced.includes('not a clean-machine bootstrap')&&advanced.includes('RELEASE PENDING'),'Artifact and release boundaries required');
 const cases=receipt.runtimes[language].verification.cases;
 for(const name of ['explicit-item-removal','state-transitions','stale-order'])assert.equal(cases[name].status,'PASS',`Missing retained basis ${language}/${name}`);
 const more=[...advanced.matchAll(/<!-- order-excerpt: ([^\n]+) -->\n```[^\n]+\n([\s\S]*?)\n```/g)];
 assert.equal(more.length,language==='rust'?5:4,`Missing deletion/readback/state/conflict native excerpts: ${language}`);
 for(const [,source,code]of more){assert(source.startsWith(`static/examples/order/p2-insights/native/${language}/`));const bytes=fs.readFileSync(path.join(root,source));assert.equal(hash(bytes),receipt.inputs[source],`Retained example drift: ${source}`);assert(normalized(bytes.toString()).includes(normalized(code)),`Advanced excerpt drift: ${source}`);excerpts++;}

 const queries=read(`docs/languages/${language}/advanced/order-queries.md`);
 assert(sidebars.includes(`languages/${language}/advanced/order-queries`),`Missing query tutorial sidebar: ${language}`);
 for(const anchor of ['prepare','export','retained-ids','summaries','troubleshoot','evidence'])assert(queries.includes(`{#${anchor}}`),`Missing query recipe ${language}/${anchor}`);
 for(const anchor of ['export','retained-ids','summaries'])assert(coverage.includes(`/docs/languages/${language}-order-queries#${anchor}`),`Missing query coverage cell ${language}/${anchor}`);
 for(const linked of [tutorial,advanced,debugging])assert(linked.includes(`/docs/languages/${language}-order-queries`),'Query reader/recovery navigation required');
 assert(queries.includes('not a clean-machine bootstrap')&&queries.includes('RELEASE PENDING'),'Query prerequisite/release scope required');
 assert(queries.includes('p2-pages/fixture.json')&&queries.includes('p2-insights/fixture.json'),'Separate export/insights fixtures required');
 for(const term of ['OFFSET_FALLBACK:CACHE_MISS','ID_SET_FALLBACK_LIMIT_EXCEEDED','observedCount=5','35350','15600','sum **null**'])assert(queries.includes(term),`Missing query result/plan explanation: ${language}/${term}`);
 assert(debugging.includes('{#order-query-troubleshooting}'),'Native query diagnosis table required');
 for(const name of ['continuous-pages','retained-id-pages','order-analytics'])assert.equal(cases[name].status,'PASS',`Missing retained query basis ${language}/${name}`);
 const queryExcerpts=[...queries.matchAll(/<!-- order-excerpt: ([^\n]+) -->\n```[^\n]+\n([\s\S]*?)\n```/g)];assert.equal(queryExcerpts.length,6,`Export/store/ID/group/overall/facet excerpts required: ${language}`);
 for(const [,source,code]of queryExcerpts){assert(source.startsWith(`static/examples/order/p2-insights/native/${language}/`));const bytes=fs.readFileSync(path.join(root,source));assert.equal(hash(bytes),receipt.inputs[source],`Retained example drift: ${source}`);assert(normalized(bytes.toString()).includes(normalized(code)),`Query excerpt drift: ${source}`);excerpts++;}

 const isolation=read(`docs/languages/${language}/advanced/order-isolation.md`),api=read('docs/reference/order-api-usage.md');
 assert(sidebars.includes(`languages/${language}/advanced/order-isolation`),`Missing isolation sidebar: ${language}`);
 for(const anchor of ['model-upgrade','trusted-context','request-gate','scoped-reads','retained-scope','authorized-writes','run','troubleshoot','evidence'])assert(isolation.includes(`{#${anchor}}`),`Missing isolation recipe ${language}/${anchor}`);
 for(const anchor of ['model-upgrade','scoped-reads','authorized-writes'])assert(coverage.includes(`/docs/languages/${language}-order-isolation#${anchor}`),`Missing isolation coverage ${language}/${anchor}`);
 for(const linked of [tutorial,advanced,queries,debugging,api,read(`docs/languages/${language}/scenarios.md`)])assert(linked.includes(`/docs/languages/${language}-order-isolation`),`Missing isolation navigation ${language}`);
 for(const term of ['1.1.0','not a clean-machine bootstrap','per-session tenant/actor','7700','NOT_FOUND','INVALID_TRUSTED_SCOPE','ITEM_LIMIT','FORGED_SCOPE','pending deployment','Raw Q/database'])assert(isolation.includes(term),`Missing isolation boundary ${language}/${term}`);
 assert(debugging.includes('{#order-isolation-troubleshooting}'),`Missing isolation recovery table: ${language}`);
 const verified=isolationReceipt.runtimes[language].verification;assert.equal(verified.cases['tenant-isolation'].status,'PASS');
 assert(isolation.includes(verified.qualification==='published-runtime'?'published runtime PASS':'WORKSPACE PASS — RELEASE PENDING'),`Isolation publication boundary: ${language}`);
 const isolationExcerpts=[...isolation.matchAll(/<!-- order-excerpt: ([^\n]+) -->\n```[^\n]+\n([\s\S]*?)\n```/g)];assert.equal(isolationExcerpts.length,5,`Context/validation/scope/read/write excerpts required: ${language}`);
 for(const [,source,code]of isolationExcerpts){assert(source.startsWith(`static/examples/order/p2-isolation/native/${language}/`));const bytes=fs.readFileSync(path.join(root,source));assert.equal(hash(bytes),isolationReceipt.inputs[source],`Retained isolation example drift: ${source}`);assert(normalized(bytes.toString()).includes(normalized(code)),`Isolation excerpt drift: ${source}`);excerpts++;}
}
assert(sidebars.includes('reference/seven-language-doc-coverage')&&sidebars.includes('reference/order-api-usage'));
assert(coverage.includes('Partial for all seven')&&coverage.includes('Planned'),'Remaining documentation gaps must stay visible');
console.log(`Language documentation: seven core, mutation, query and isolation tutorial/API/troubleshooting paths and ${excerpts} source-bound excerpts checked; no native programs executed.`);
