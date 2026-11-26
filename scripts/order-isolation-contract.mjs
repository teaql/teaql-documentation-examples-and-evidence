import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {insightsReceiptPath,validateInsightsReceipt} from './order-insights-contract.mjs';
import {nativeRuntimeIds} from './order-native-contract.mjs';
import {isolationCatalog,resolveProbe,parseIsolation,checkIsolationResult,checkIsolationSQL,expectedIsolationSnapshot} from './order-isolation.mjs';
export const isolationReceiptPath='static/examples/order/p2-isolation/evidence/native-sqlite-2026-10-27.json';
const hash=x=>createHash('sha256').update(x).digest('hex');
export function validateIsolationRun(build,run,options){
 assert.equal(build.suite,'order-isolation');assert.equal(build.status,'PASS');assert.equal(run.suite,'order-isolation');assert.equal(run.status,'PASS');assert.equal(run.passed,1);assert.equal(run.total,1);assert.deepEqual(Object.keys(run.cases),['tenant-isolation']);assert.equal(run.cases['tenant-isolation'].status,'PASS');assert.deepEqual(run.errors,[]);assert.equal(run.checkpoints.length,50);
 assert.equal(run.generatedFiles.status,'PASS');assert.deepEqual(run.inputs,build.inputs);assert.deepEqual(run.executionFiles,build.executionFiles);
 const lang=run.logs.find(l=>l.label.endsWith('-bootstrap-native')).label.split('-')[0],texts=new Map();
 for(const l of run.logs){assert.equal(l.exitCode,0);const data=options.readLog(l.log);assert.equal(hash(data),l.sha256);texts.set(l.log,data.toString());}
 const exact=name=>{const found=run.logs.filter(l=>l.label===`${lang}-isolation-${name}`);assert.equal(found.length,1,`Missing/duplicate ${name}`);return texts.get(found[0].log);};
 const checks=run.checkpoints;assert.equal(checks[0].phase,'bootstrap');assert.equal(checks[1].phase,'seed');assert.deepEqual(JSON.parse(exact('bootstrap-database')),checks[0].snapshot);assert.deepEqual(JSON.parse(exact('seed-database')),checks[1].snapshot);
 const seed=checks[1].snapshot;assert.equal(seed.orders.length,8);assert.equal(seed.items.length,16);assert.equal(seed.roots.length,2);assert.equal(seed.statuses.length,3);assert.deepEqual(seed.roots.map(r=>r.tenant_key).sort(),['TENANT-A','TENANT-B']);assert(seed.orders.every(o=>o.version===1&&o.total_minor===3850));assert(seed.items.every(i=>i.version===1&&i.product_name===i.sku_code));
 assert(exact('seed-native').includes('auditReason')&&exact('seed-native').includes('Seed isolated tenant Order fixture'));assert(exact('bootstrap-native').includes('ORDER_OK phase=bootstrap'));
 const expected=[...isolationCatalog.probes,{id:'cache-switch',code:'OK',phase:'cache'}],steps=run.cases['tenant-isolation'].steps;assert.equal(steps.length,46);let n=2;
 function verifyStep(step,spec,baseline){
  assert.equal(step.status,'PASS');for(const [k,v] of Object.entries(spec))assert.deepEqual(step[k],v,`Changed ${step.id} ${k}`);
  const original={...step};if(typeof original.readback==='object')delete original.readback;
  const log=exact(step.id+'-native');assert.deepEqual(parseIsolation(log,step.phase??'request'),step.result);checkIsolationResult(step.result,baseline,original);checkIsolationSQL(log,original);
  const checkpoint=checks[n++];assert.equal(checkpoint.phase,step.id);assert.deepEqual(JSON.parse(exact(step.id+'-database')),step.after);assert.deepEqual(checkpoint.snapshot,step.after);expectedIsolationSnapshot(seed,step.after,original);
  const command=run.logs.find(l=>l.label===`${lang}-isolation-${step.id}-database`),folder=path.basename(path.dirname(command.args[4]));
  assert.deepEqual(JSON.parse(options.readFile(path.join(folder,'baseline.json'))),seed);
  const saved=JSON.parse(options.readFile(path.join(folder,step.id+'-spec.json')));for(const [k,v] of Object.entries(spec))assert.deepEqual(saved[k],v);assert.deepEqual(JSON.parse(options.readFile(path.join(folder,step.id+'-result.json'))),step.result);
  if(step.request)assert.deepEqual(JSON.parse(options.readFile(path.join(folder,step.id+'-request.json'))),step.request);
 }
 for(const [index,template] of expected.entries()){
  const spec=resolveProbe(template,seed),step=steps[index];verifyStep(step,spec,seed);
  if(spec.mutation){assert(step.readback);const rb=step.readback;assert.equal(rb.id,step.id+'-readback');assert.equal(rb.readback,true);assert.equal(rb.code,'OK');assert.deepEqual(rb.mutation,spec.mutation);assert.deepEqual(rb.request,{op:'detail',orderId:spec.request.orderId});
   verifyStep({...rb,status:'PASS'}, {id:rb.id,session:spec.session,code:'OK',mutation:spec.mutation,request:rb.request,readback:true},step.after);assert.deepEqual(rb.after,step.after);
  }else assert.equal(step.readback,undefined);
 }
 assert.equal(n,50);assert.equal(run.logs.filter(l=>l.label.endsWith('-database')).length,50);
}
export function validateIsolationReceipt(r,root){
 assert.equal(r.stage,'order-p2-isolation-native-sqlite-verified');assert.equal(r.passedAssertions,7);assert.equal(r.totalAssertions,7);assert.equal(r.passedDatabases,7);assert.equal(r.databaseCheckpoints,350);assert.equal(r.probesPerRuntime,46);assert.equal(r.freshOnlineEvaluation,false);assert.equal(r.discoveryMode,'local-evaluation-generation-and-assist');assert.deepEqual(Object.keys(r.runtimes),nativeRuntimeIds);
 for(const [file,digest] of Object.entries({...r.inputs,...r.evidence})){const p=path.resolve(root,file);assert(p.startsWith(path.resolve(root)+path.sep));assert.equal(hash(fs.readFileSync(p)),digest,`Isolation evidence changed: ${file}`);}
 assert.equal(r.coreBaseline.path,insightsReceiptPath);assert.equal(hash(fs.readFileSync(path.join(root,r.coreBaseline.path))),r.coreBaseline.sha256);const core=JSON.parse(fs.readFileSync(path.join(root,insightsReceiptPath)));validateInsightsReceipt(core,root);assert.deepEqual(r.schoolBaseline,core.schoolBaseline);
 const base='static/examples/order/p2-isolation/',evaluation=JSON.parse(fs.readFileSync(path.join(root,base+'discovery/evaluation.json'))),discovery=JSON.parse(fs.readFileSync(path.join(root,base+'discovery/manifest.json')));
 assert.equal(evaluation.mode,'local-generator-evaluation');assert.equal(evaluation.errors,0);assert.equal(evaluation.warnings,1);assert.equal(evaluation.suggestions,2);assert.deepEqual(evaluation.skippedRules,[]);assert.equal(evaluation.modelSha256,r.inputs[base+'model.xml']);assert.notEqual(evaluation.modelSha256,core.inputs['static/examples/order/model.xml']);
 assert.equal(discovery.mode,r.discoveryMode);assert.equal(discovery.modelSha256,evaluation.modelSha256);assert.equal(discovery.tests.failed,0);assert(discovery.tests.passed>0);assert.equal(discovery.logSha256,r.inputs[base+'discovery/'+discovery.log]);
 assert.deepEqual(discovery.languages.map(l=>l.id),nativeRuntimeIds);
 for(const source of discovery.sources)assert.equal(source.sha256,r.inputs[base+'discovery/'+source.copy]);
 for(const item of discovery.languages){assert(item.calls.length>=25);assert.equal(new Set(item.calls.map(c=>c.scope)).size,item.calls.length);for(const c of item.calls)assert.equal(c.sha256,r.inputs[base+'discovery/'+c.file]);assert.equal(item.guideSha256,r.inputs[base+'discovery/'+item.guide]);}
 for(const language of nativeRuntimeIds){const item=r.runtimes[language],key=language==='go'?'golang':language;
  assert.deepEqual(item.build.runtimeSource,core.runtimes[language].build.runtimeSource);assert.deepEqual(item.verification.runtimeSource,item.build.runtimeSource);assert.equal(item.verification.qualification,core.runtimes[language].verification.qualification);assert.equal(item.generation.mode,'local-generator');assert.equal(item.generation.modelSha256,evaluation.modelSha256);
  validateIsolationRun(item.build,item.verification,{readLog:f=>fs.readFileSync(path.join(root,r.logDirectory,f)),readFile:f=>fs.readFileSync(path.join(root,r.logDirectory,key,f))});
  for(const [file,digest] of Object.entries(item.build.inputs))assert.equal(digest,r.inputs[file]);for(const [file,digest] of Object.entries(item.build.applicationSources))assert.equal(digest,r.inputs[base+`native/${language}/${file}`]);
 }
}
