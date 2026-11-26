import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {nativeRuntimeIds} from './order-native-contract.mjs';
import {pagesReceiptPath,validatePagesReceipt,validatePagesRun} from './order-pages-contract.mjs';
import {parseOrderReport} from './order-evidence.mjs';
import {insightCases,retainedSteps,summarySteps,checkRetained,checkSummary,checkInsightLog} from './order-insights.mjs';
export const insightsReceiptPath='static/examples/order/p2-insights/evidence/native-sqlite-2026-10-27.json';
const hash=data=>createHash('sha256').update(data).digest('hex');
export function validateInsightsRun(build,run,options){
 assert.equal(build.suite,'order-insights');assert.equal(run.suite,'order-insights');assert.equal(run.status,'PASS');assert.equal(run.passed,17);assert.equal(run.total,17);assert.equal(Object.keys(run.cases).length,17);
 validatePagesRun({...build,suite:'order-pages'},{...run,suite:'order-pages',passed:15,total:15,cases:Object.fromEntries(Object.entries(run.cases).filter(([id])=>!insightCases.includes(id))),checkpoints:run.checkpoints.filter(c=>!c.phase.startsWith('insights/')),logs:run.logs.filter(l=>!l.label.includes('-insights-'))},options);
 const language=run.logs.find(r=>r.label.endsWith('-bootstrap')).label.split('-')[0];
 const texts=new Map();for(const l of run.logs){assert.equal(l.exitCode,0);const data=options.readLog(l.log);assert.equal(hash(data),l.sha256);texts.set(l.log,data.toString());}
 const exact=name=>{const logs=run.logs.filter(l=>l.label===`${language}-insights-${name}`);assert.equal(logs.length,1,`Missing/duplicate ${name}`);return texts.get(logs[0].log);};
 const checks=run.checkpoints.filter(c=>c.phase.startsWith('insights/'));assert.equal(checks.length,13);assert.equal(run.checkpoints.length,106);
 assert.deepEqual(checks.map(c=>c.phase),['insights/bootstrap','insights/seed',...retainedSteps.map(s=>'insights/retained-'+s.id),...summarySteps.map(s=>'insights/summary-'+s.id)]);
 for(const c of checks)assert.deepEqual(JSON.parse(exact(c.phase.slice(9)+'-database')),c.snapshot);
 const seed=checks[1].snapshot;assert.equal(checks[0].snapshot.orders.length,0);assert.equal(checks[0].snapshot.items.length,0);assert.equal(seed.orders.length,10);assert.equal(seed.items.length,30);
 assert.deepEqual([...new Set(seed.orders.map(o=>o.order_status))].sort(),[1001,1002,1003]);assert.equal(seed.orders.filter(o=>o.currency_code==='EUR').length,1);
 assert(exact('bootstrap-native').includes('ORDER_OK phase=bootstrap'));assert(exact('seed-native').includes('auditReason')&&exact('seed-native').includes('Seed the Order workflow fixture'));
 let n=2;
 for(const [kind,id,steps,check] of [['retained','retained-id-pages',retainedSteps,checkRetained],['summary','order-analytics',summarySteps,checkSummary]]){
  const entry=run.cases[id];assert.equal(entry.status,'PASS');assert.equal(entry.steps.length,steps.length);
  for(const [index,step] of steps.entries()){
   const v=entry.steps[index];for(const [key,value] of Object.entries(step))assert.deepEqual(v[key],value);assert.equal(v.status,'PASS');
   const name=kind+'-'+step.id,phase='insights-'+kind,log=exact(name+'-native');assert(log.includes('ORDER_OK phase='+phase));assert.deepEqual(parseOrderReport(log,phase),v.result);check(v.result,seed,step);checkInsightLog(log,kind,step,v.result);
   assert.equal(exact(name+'-oracle').trim(),'ORDER_INSIGHTS_ORACLE_OK');assert.deepEqual(v.after,seed);assert.deepEqual(checks[n++].snapshot,seed);
   const cmd=run.logs.find(l=>l.label===`${language}-insights-${name}-oracle`),folder=path.basename(path.dirname(cmd.args[2]));
   assert.deepEqual(JSON.parse(options.readBarrier(path.join(folder,path.basename(cmd.args[2])))),{kind,...step});assert.deepEqual(JSON.parse(options.readBarrier(path.join(folder,path.basename(cmd.args[3])))),v.result);
  }
 }
 assert.equal(n,13);assert.equal(run.logs.filter(l=>l.label.endsWith('-database')||l.label.includes('-database-')).length,106);
}
export function validateInsightsReceipt(r,root){
 assert.equal(r.stage,'order-p2-insights-native-sqlite-verified');assert.equal(r.passedAssertions,119);assert.equal(r.totalAssertions,119);assert.equal(r.newP2Assertions,14);assert.equal(r.passedDatabases,7);assert.equal(r.databaseCheckpoints,742);
 assert.equal(r.discoveryMode,'local-evidence-only-user-selected');assert.equal(r.freshOnlineEvaluation,false);assert.deepEqual(Object.keys(r.runtimes),nativeRuntimeIds);
 for(const [file,digest] of Object.entries({...r.inputs,...r.evidence})){const p=path.resolve(root,file);assert(p.startsWith(path.resolve(root)+path.sep));assert.equal(hash(fs.readFileSync(p)),digest,`Order insights evidence changed: ${file}`);}
 assert.equal(r.paginationBaseline.path,pagesReceiptPath);assert.equal(hash(fs.readFileSync(path.join(root,pagesReceiptPath))),r.paginationBaseline.sha256,'Prior pagination receipt changed');
 const prior=JSON.parse(fs.readFileSync(path.join(root,pagesReceiptPath)));validatePagesReceipt(prior,root);
 for(const field of ['firstFlowBaseline','concurrencyBaseline','completeP1Baseline','schoolBaseline'])assert.deepEqual(r[field],prior[field]);
 const base='static/examples/order/p2-insights/discovery/',manifest=JSON.parse(fs.readFileSync(path.join(root,base+'manifest.json'))),review=JSON.parse(fs.readFileSync(path.join(root,base+'model-review.json')));
 assert.equal(review.mode,r.discoveryMode);assert.equal(review.freshOnlineEvaluation,false);assert.equal(review.modelSha256,r.inputs['static/examples/order/model.xml']);assert.equal(review.modelSha256,prior.inputs['static/examples/order/model.xml']);assert.equal(review.errors,0);
 assert.equal(review.evaluationSha256,r.inputs[base+'evaluation-baseline.log']);assert.equal(review.evaluationSha256,prior.inputs['static/examples/order/p2-pages/discovery/evaluation.log']);
 assert.equal(manifest.mode,'local-generator-render');assert.equal(manifest.modelSha256,review.modelSha256);assert.equal(manifest.testLogSha256,r.inputs[base+'local-assist-test.log']);assert.deepEqual(manifest.tests,{tests:1,failures:0,errors:0,skipped:0});
 assert.deepEqual(manifest.runtimes.map(x=>x.runtime),nativeRuntimeIds);
 for(const item of manifest.runtimes){assert.equal(item.calls.length,20);assert.equal(new Set(item.calls.map(c=>c.scope)).size,20);assert.equal(item.guideSha256,r.inputs[base+item.language+'/AGENTS.md']);for(const call of item.calls)assert.equal(call.sha256,r.inputs[base+call.file]);}
 for(const source of manifest.generator.sources)assert.equal(source.sha256,r.inputs[base+source.copy]);
 const fixture=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/fixture.json'))),expectations=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/expectations.json')));
 for(const language of nativeRuntimeIds){const item=r.runtimes[language],key=language==='go'?'golang':language;
  assert.equal(item.verification.qualification,prior.runtimes[language].verification.qualification);assert.equal(item.schoolQualification,prior.runtimes[language].schoolQualification);
  validateInsightsRun(item.build,item.verification,{fixture,expectations,readLog:file=>fs.readFileSync(path.join(root,r.logDirectory,file)),readBarrier:file=>fs.readFileSync(path.join(root,r.logDirectory,key,file))});
  for(const [file,digest] of Object.entries(item.build.inputs))assert.equal(digest,r.inputs[file]);
  for(const [file,digest] of Object.entries(item.build.applicationSources))assert.equal(digest,r.inputs[`static/examples/order/p2-insights/native/${language}/${file}`]);
  assert.equal(item.generation.modelSha256,review.modelSha256);
  if(language!=='dotnet')assert.deepEqual(item.build.runtimeSource,prior.runtimes[language].build.runtimeSource);
  else {
   const repair=JSON.parse(fs.readFileSync(path.join(root,base+'dotnet-repair.json')));
   assert.equal(repair.status,'workspace-pending-release');assert.deepEqual(repair.baselineSource,prior.runtimes.dotnet.build.runtimeSource);assert.deepEqual(repair.repairedSource,item.build.runtimeSource);
   assert.notEqual(repair.repairedSource.sourceSha256,repair.baselineSource.sourceSha256);assert.equal(repair.repairedSource.commit,repair.baselineSource.commit);
   assert.equal(repair.patchSha256,r.inputs[base+repair.patch]);assert.equal(repair.testLogSha256,r.inputs[base+repair.testLog]);assert.deepEqual(repair.tests,{passed:17,failed:0,skipped:0});
   assert(/Passed:\s+17/.test(fs.readFileSync(path.join(root,base+repair.testLog),'utf8')));
   for(const source of repair.sources)assert.equal(source.sha256,r.inputs[base+source.copy]);
   const failedPath=path.join(r.logDirectory,repair.failedAttempt);assert.equal(repair.failedAttemptSha256,r.evidence[failedPath]);
   const failed=JSON.parse(fs.readFileSync(path.join(root,failedPath)));assert.equal(failed.status,'FAIL');assert.deepEqual(failed.runtimeSource,repair.baselineSource);
   const isolation=failed.cases['retained-id-pages'].steps.find(s=>s.id==='isolation');assert.equal(isolation.status,'FAIL');assert.equal(isolation.result.pages[1].plan,'ID_SET_HIT');assert.equal(isolation.result.pages[1].total,8);
  }
 }
}
