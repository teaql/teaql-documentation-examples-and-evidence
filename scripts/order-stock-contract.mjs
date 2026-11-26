import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {isolationReceiptPath,validateIsolationReceipt} from './order-isolation-contract.mjs';import {nativeRuntimeIds} from './order-native-contract.mjs';
import {stockCatalog,stockFixture,parseStock,checkStockResult,checkStockSQL,expectedStockSnapshot,assertStockRace} from './order-stock.mjs';
export const stockReceiptPath='static/examples/order/p2-stock/evidence/native-sqlite-2026-10-28.json';
const hash=x=>createHash('sha256').update(x).digest('hex');
export function checkStockScopeSQL(log,seed,session){
 const text=log.slice(log.indexOf('ORDER_STOCK_BEGIN')).replaceAll('\\"','"');
 const write=text.search(/\b(?:UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+["`]*(?:commerce_platform|customer_order|inventory|stock_reservation)_data/i),before=write<0?text:text.slice(0,write);
 const lines=before.split(/\r?\n/);for(const [index,line] of lines.entries()){if(!/SELECT/i.test(line))continue;
  const table=line.match(/FROM\s+["`]?([a-z_]+)/i)?.[1],required=table==='customer_order_data'?['commerce_platform','buyer_reference']:table==='inventory_data'?['commerce_platform','sku_code']:table==='stock_reservation_data'?['commerce_platform','buyer_reference','request_key']:table==='commerce_platform_data'?['tenant_key']:[];
  if(!required.length)continue;const where=line.slice(line.search(/\bWHERE\b/i));assert(/\bWHERE\b/i.test(line),'Require provider scope predicates');
  if(table==='commerce_platform_data'&&!where.includes('tenant_key')){
   const root=seed?.roots.find(r=>r.tenant_key===stockFixture.sessions[session]?.tenant),meta=lines.slice(Math.max(0,index-3),index).join(' ');assert(root&&new RegExp('^WHERE \\(id = '+root.id+'\\) LIMIT 10000$').test(where.trim()),'Runtime preflight must use the admitted root identity');assert(meta.includes('runtime: load state for an audited graph mutation')&&meta.includes('auditReason=Some("Reserve Order inventory atomically")'),'Require audited runtime preflight metadata');continue;
  }
  for(const field of required)assert(where.includes(field),`Missing trusted provider predicate: ${field}`);
 }
}
export function validateStockRun(build,run,options){
 assert.equal(build.suite,'order-stock');assert.equal(build.status,'PASS');assert.equal(run.suite,'order-stock');assert.equal(run.status,'PASS');assert.equal(run.passed,1);assert.equal(run.total,1);assert.deepEqual(run.errors,[]);assert.deepEqual(Object.keys(run.cases),['inventory-reservation']);const c=run.cases['inventory-reservation'];assert.equal(c.status,'PASS');assert.equal(c.steps.length,35);assert.equal(c.rounds.length,6);assert.equal(run.checkpoints.length,56);assert.equal(run.generatedFiles.status,'PASS');assert.deepEqual(run.inputs,build.inputs);assert.deepEqual(run.executionFiles,build.executionFiles);
 const lang=run.logs.find(l=>l.label.endsWith('-bootstrap-native')).label.split('-')[0],texts=new Map();
 for(const l of run.logs){assert.equal(l.exitCode,0);const data=options.readLog(l.log);assert.equal(hash(data),l.sha256);texts.set(l.log,data.toString());}
 const exact=(name,kind)=>{const found=run.logs.filter(l=>l.label===`${lang}-stock-${name}-${kind}`);assert.equal(found.length,1,`Missing/duplicate ${name} ${kind}`);return texts.get(found[0].log);};
 assert(exact('bootstrap','native').includes('ORDER_OK phase=bootstrap'));assert(exact('seed','native').includes('Seed stock reservation fixture')&&exact('seed','native').includes('auditReason'));
 const checkpoints=run.checkpoints;assert.equal(checkpoints[0].phase,'bootstrap');assert.equal(checkpoints[1].phase,'seed');const seed=checkpoints[1].snapshot;assert.deepEqual(JSON.parse(exact('seed','database')),seed);assert.equal(seed.orders.length,16);assert.equal(seed.items.length,16);assert.equal(seed.inventory.length,4);assert.equal(seed.reservations.length,0);let index=2;
 function checkSnapshot(name,after,commits){const checkpoint=checkpoints[index++];assert.equal(checkpoint.phase,name);assert.deepEqual(JSON.parse(exact(name,'database')),checkpoint.snapshot);if(after)assert.deepEqual(after,checkpoint.snapshot);expectedStockSnapshot(seed,checkpoint.snapshot,commits);return checkpoint.snapshot;}
 const original={session:'a',request:stockCatalog.request},commits=[original],receipt=c.steps.find(s=>s.id==='reserve').result.receiptId;
 const expected=[...stockCatalog.probes.map(p=>({...p,commits:[],options:{}})),
  {id:'reserve',session:'a',request:original.request,code:'RESERVED',commits,options:{}},
  ...['replay','replay-new-process'].map(id=>({id,session:'a',request:original.request,code:'REPLAY',commits,options:{receiptId:receipt}})),
  ...[['changed-quantity',{quantity:3}],['changed-order',{orderNumber:'ORD-STOCK-002'}],['changed-sku',{sku:'SKU-CONTROL'}]].map(([id,patch])=>({id,session:'a',request:{...original.request,...patch},code:'IDEMPOTENCY_CONFLICT',commits,options:{}})),
  {id:'new-key-confirmed',session:'a',request:{...original.request,requestKey:'REQ-OTHER'},code:'ORDER_NOT_DRAFT',commits,options:{}},
  {id:'exact-depletion',session:'a',request:{...original.request,orderNumber:'ORD-STOCK-004',quantity:5},code:'RESERVED',commits:[{session:'a',request:{...original.request,orderNumber:'ORD-STOCK-004',quantity:5}}],options:{}},
  {id:'depleted-reject',session:'a',request:{...original.request,orderNumber:'ORD-STOCK-002',requestKey:'REQ-DEPLETED'},code:'OUT_OF_STOCK',commits:[{session:'a',request:{...original.request,orderNumber:'ORD-STOCK-004',quantity:5}}],options:{}},
  {id:'scoped-key-a',session:'a',request:original.request,code:'RESERVED',commits,options:{}},
  {id:'scoped-key-b',session:'b',request:original.request,code:'OUT_OF_STOCK',commits,options:{}},
  {id:'scoped-key-c',session:'c',request:original.request,code:'RESERVED',commits:[original,{...original,session:'c'}],options:{}},
  {id:'rollback',session:'a',request:original.request,code:'TRANSACTION_ABORTED',commits:[],options:{}},
  {id:'retry-after-rollback',session:'a',request:original.request,code:'RESERVED',commits,options:{}}];assert.equal(expected.length,35);
 const folder=path.dirname(checkpoints[0].database);
 assert.deepEqual(JSON.parse(options.readFile(path.join(folder,'baseline.json'))),seed);
 for(const [i,spec] of expected.entries()){
  if(spec.id==='rollback')checkSnapshot('fault-before',seed,[]);
  const step=c.steps[i];assert.equal(step.status,'PASS');for(const [k,v] of Object.entries(spec))assert.deepEqual(step[k],v,`Stock specification drift: ${spec.id} ${k}`);
  const log=exact(step.id,'native');checkStockScopeSQL(log,seed,step.session);assert.deepEqual(parseStock(log),step.result);checkStockResult(step.result,spec.code,spec.options);checkStockSQL(log,step.result,{rollback:spec.code==='TRANSACTION_ABORTED'});checkSnapshot(step.id,step.after,spec.commits);
  const saved=JSON.parse(options.readFile(path.join(folder,step.id+'-spec.json')));for(const [k,v] of Object.entries(spec))assert.deepEqual(saved[k],v);assert.deepEqual(JSON.parse(options.readFile(path.join(folder,step.id+'-request.json'))),spec.request);assert.deepEqual(JSON.parse(options.readFile(path.join(folder,step.id+'-result.json'))),step.result);
 }
 const faultCommands=['install','remove'].map(op=>{const found=run.logs.filter(l=>l.label===`${lang}-stock-${op}-fault`);assert.equal(found.length,1);assert(found[0].args[0].endsWith('/p2-stock/install_fault.py'));assert.equal(found[0].args.at(-1),op);return found[0];});assert(faultCommands[0].finishedAt<faultCommands[1].startedAt);
 for(const [i,round] of c.rounds.entries()){
  const kind=i<3?'oversell':'duplicate',n=i%3+1;assert.equal(round.id,`${kind}-${n}`);assert.equal(round.kind,kind);assert.equal(round.status,'PASS');checkSnapshot(round.id+'-before',round.before,[]);checkSnapshot(round.id+'-waiting',round.waiting,[]);assert.deepEqual(round.before,seed);assert.deepEqual(round.waiting,seed);assert.equal(round.workers.length,2);
  const barrier=path.join(folder,round.id+'-barrier');assert.equal(options.readFile(path.join(barrier,'release')).toString(),'parent-release');
  for(const [j,w] of round.workers.entries()){
   assert.equal(w.worker,String(j));assert.equal(w.session,'a');assert.deepEqual(w.request,{...stockCatalog.request,requestKey:kind==='oversell'&&j===1?'REQ-RACE-B':'REQ-RACE-A',orderNumber:kind==='oversell'&&j===1?'ORD-STOCK-002':'ORD-STOCK-001'});
   const log=exact(round.id+'-'+w.worker,'native');checkStockScopeSQL(log,seed,w.session);assert.deepEqual(parseStock(log,'worker'),w.result);checkStockSQL(log,w.result);assert.deepEqual(JSON.parse(options.readFile(path.join(barrier,w.worker+'.ready'))),w.ready);assert.deepEqual(JSON.parse(options.readFile(path.join(folder,round.id+'-'+w.worker+'-request.json'))),w.request);assert.deepEqual(JSON.parse(options.readFile(path.join(folder,round.id+'-'+w.worker+'-result.json'))),w.result);
   const cmd=run.logs.find(l=>l.label===`${lang}-stock-${round.id}-${w.worker}-native`),waiting=run.logs.find(l=>l.label===`${lang}-stock-${round.id}-waiting-database`);assert(cmd.startedAt<waiting.startedAt&&cmd.finishedAt>waiting.finishedAt,'Both independent workers must wait during the database checkpoint');
  }
  assertStockRace(round);checkSnapshot(round.id+'-after',round.after,[round.workers.find(w=>w.result.code==='RESERVED')]);assert.deepEqual(JSON.parse(options.readFile(path.join(folder,round.id+'-round.json'))),round);
 }
 assert.equal(index,56);assert.equal(run.logs.filter(l=>l.label.endsWith('-database')).length,56);
}
export function validateStockReceipt(r,root){
 assert.equal(r.stage,'order-p2-stock-native-sqlite-verified');assert.equal(r.passedAssertions,7);assert.equal(r.totalAssertions,7);assert.equal(r.passedDatabases,7);assert.equal(r.databaseCheckpoints,392);assert.equal(r.requestsPerRuntime,47);assert.equal(r.concurrentRounds,42);assert.equal(r.freshOnlineEvaluation,false);assert.equal(r.discoveryMode,'local-evaluation-generation-and-assist');assert.deepEqual(Object.keys(r.runtimes),nativeRuntimeIds);
 for(const [file,digest] of Object.entries({...r.inputs,...r.evidence})){const p=path.resolve(root,file);assert(p.startsWith(path.resolve(root)+path.sep));assert.equal(hash(fs.readFileSync(p)),digest,`Stock evidence changed: ${file}`);}
 assert.equal(r.previousBaseline.path,isolationReceiptPath);assert.equal(hash(fs.readFileSync(path.join(root,isolationReceiptPath))),r.previousBaseline.sha256);const previous=JSON.parse(fs.readFileSync(path.join(root,isolationReceiptPath)));validateIsolationReceipt(previous,root);assert.deepEqual(r.schoolBaseline,previous.schoolBaseline);assert.deepEqual(r.coreBaseline,previous.coreBaseline);
 const base='static/examples/order/p2-stock/',evaluation=JSON.parse(fs.readFileSync(path.join(root,base+'discovery/evaluation.json'))),discovery=JSON.parse(fs.readFileSync(path.join(root,base+'discovery/manifest.json')));
 assert.equal(evaluation.mode,'local-generator-evaluation');assert.equal(evaluation.errors,0);assert.equal(evaluation.warnings,0);assert.equal(evaluation.suggestions,2);assert.deepEqual(evaluation.skippedRules,[]);assert.equal(evaluation.modelSha256,r.inputs[base+'model.xml']);assert.equal(discovery.modelSha256,evaluation.modelSha256);assert.equal(discovery.mode,r.discoveryMode);assert.equal(discovery.tests.failed,0);assert(discovery.tests.passed>=4);for(const log of discovery.logs)assert.equal(log.sha256,r.inputs[base+'discovery/'+log.file]);for(const source of discovery.sources)assert.equal(source.sha256,r.inputs[base+'discovery/'+source.copy]);assert.deepEqual(discovery.languages.map(l=>l.id),nativeRuntimeIds);
 for(const item of discovery.languages){assert.equal(item.calls.length,49);assert.equal(new Set(item.calls.map(c=>c.scope)).size,49);for(const call of item.calls)assert.equal(call.sha256,r.inputs[base+'discovery/'+call.file]);assert.equal(item.guideSha256,r.inputs[base+'discovery/'+item.guide]);}
 for(const language of nativeRuntimeIds){const item=r.runtimes[language],key=language==='go'?'golang':language;assert.deepEqual(item.build.runtimeSource,previous.runtimes[language].build.runtimeSource);assert.deepEqual(item.verification.runtimeSource,item.build.runtimeSource);assert.equal(item.verification.qualification,previous.runtimes[language].verification.qualification);assert.equal(item.generation.mode,'local-generator');assert.equal(item.generation.modelSha256,evaluation.modelSha256);const rendered=discovery.languages.find(l=>l.id===language);assert.deepEqual(item.verification.generatedFiles.files,rendered.generatedFiles);assert.equal(item.verification.generatedFiles.applicationGuideSha256,rendered.guideSha256);assert.deepEqual(item.build.runtimePackage,previous.runtimes[language].build.runtimePackage);validateStockRun(item.build,item.verification,{readLog:f=>fs.readFileSync(path.join(root,r.logDirectory,f)),readFile:f=>fs.readFileSync(path.join(root,r.logDirectory,key,f))});for(const [file,digest] of Object.entries(item.build.inputs))assert.equal(digest,r.inputs[file]);for(const [file,digest] of Object.entries(item.build.applicationSources))assert.equal(digest,r.inputs[base+`native/${language}/${file}`]);}
}
