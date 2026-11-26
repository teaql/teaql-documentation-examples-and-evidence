import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {nativeRuntimeIds,nativeReceiptPath} from './order-native-contract.mjs';
import {validateP1Run,validateP1Receipt,p1ReceiptPath} from './order-p1-contract.mjs';
import {orderCases,parseOrderReport} from './order-evidence.mjs';
import {p1Cases} from './order-p1.mjs';
import {completionCases,stateSteps,completionAudits,assertCompletionSnapshot,expectedCompleteRead,checkTransitionResult,assertRemovalConflict} from './order-completion.mjs';
export const completionReceiptPath='static/examples/order/p1-complete/evidence/native-sqlite-2026-10-27.json';
const hash=value=>createHash('sha256').update(value).digest('hex');
export function validateCompletionRun(build,run,options) {
  assert.equal(build.suite,'order-complete');assert.equal(run.suite,'order-complete');assert.equal(run.status,'PASS');
  assert.equal(run.passed,13);assert.equal(run.total,13);
  assert.deepEqual(Object.keys(run.cases).sort(),[...orderCases,...p1Cases,...completionCases].sort());
  validateP1Run({...build,suite:'order-p1'},{...run,suite:'order-p1',passed:11,total:11,
    cases:Object.fromEntries([...orderCases,...p1Cases].map(id=>[id,run.cases[id]])),
    checkpoints:run.checkpoints.filter(c=>!c.phase.startsWith('complete/')),
    logs:run.logs.filter(r=>!r.label.includes('-complete-'))},options);
  const language=run.logs.find(r=>r.label.endsWith('-bootstrap')).label.split('-')[0];
  const text=new Map();for(const record of run.logs) {assert.equal(record.exitCode,0);const data=options.readLog(record.log);assert.equal(hash(data),record.sha256);text.set(record.log,data.toString());}
  const exact=(suffix)=>{const entries=run.logs.filter(r=>r.label===`${language}-complete-${suffix}`);assert.equal(entries.length,1,`Missing or duplicate ${suffix}`);return text.get(entries[0].log);};
  const native=(name,phase,result)=>{const log=exact(name+'-native');assert(log.includes(`ORDER_OK phase=${phase}`));assert.deepEqual(parseOrderReport(log,phase),result);return log;};
  let count=0;
  const snapshot=(name,expected)=>{
    const entries=run.checkpoints.filter(c=>c.phase==='complete/'+name);assert.equal(entries.length,1);assert.deepEqual(entries[0].snapshot,expected);assert.deepEqual(JSON.parse(exact(name+'-database')),expected);count++;
  };
  const readback=(name,entry)=>{
    native(name+'-read','complete-read',entry.readback);assert.deepEqual(entry.readback,expectedCompleteRead(entry.after));
    assertCompletionSnapshot(entry.after,entry.afterRead,{kind:'unchanged'});snapshot(name+'-readback',entry.afterRead);
  };
  const seed=run.checkpoints.find(c=>c.phase==='seed').snapshot;
  const removal=run.cases['explicit-item-removal'];assert.equal(removal.status,'PASS');assert.deepEqual(removal.controls.map(c=>c.name),['omission','remove','remove-conflict']);
  for(const entry of removal.controls) {
    const name=entry.name;assert.equal(entry.status,'PASS');assert.deepEqual(entry.before,seed);snapshot(name+'-before',entry.before);
    const phase={omission:'omission-probe',remove:'remove-line','remove-conflict':'remove-conflict'}[name];
    const log=native(name,phase,entry.result),audit=name==='omission'?completionAudits.omission:completionAudits.remove;
    assert(log.includes(audit)&&log.includes('auditReason'));
    if(name==='omission')assert.deepEqual(entry.result,{previewCount:1});
    else if(name==='remove')assert.deepEqual(entry.result,{removed:'SKU-PEN'});
    else {assertRemovalConflict(entry.result,log);assert(log.includes(completionAudits.winner));}
    assertCompletionSnapshot(seed,entry.after,{kind:name});snapshot(name+'-after',entry.after);readback(name,entry);
  }
  const states=run.cases['state-transitions'];assert.equal(states.status,'PASS');assert.equal(states.steps.length,stateSteps.length);
  assert.deepEqual(states.before,seed);snapshot('states-before',states.before);let current=states.before;
  for(const [index,step] of stateSteps.entries()) {
    const entry=states.steps[index];assert.equal(entry.status,'PASS');
    for(const field of ['id','target','to','commit','edit'])assert.equal(entry[field],step[field]);
    assert.deepEqual(entry.before,current);checkTransitionResult(entry.result,current,step);
    const name='state-'+step.id,log=native(name,step.edit?'guard-edit':'transition',entry.result);
    if(step.commit)assert(log.includes(completionAudits.transition)&&log.includes('auditReason'));
    else assert(!/UPDATE\s+["`]?customer_order_data["`]?\s|UPDATE\s+["`]?order_item_data["`]?\s/i.test(log.replaceAll('\\"','"')));
    assertCompletionSnapshot(current,entry.after,step.commit?{kind:'transition',target:step.target,to:step.to}:{kind:'unchanged'});
    snapshot(name+'-after',entry.after);readback(name,entry);current=entry.after;
  }
  assert.equal(count,34);assert.equal(run.checkpoints.length,75);assert.equal(run.logs.filter(r=>r.label.includes('-database-')||r.label.endsWith('-database')).length,75);
}
export function validateCompletionReceipt(receipt,root) {
  assert.equal(receipt.stage,'order-p1-complete-native-sqlite-verified');assert.equal(receipt.passedAssertions,91);assert.equal(receipt.totalAssertions,91);assert.equal(receipt.newP1Assertions,14);assert.equal(receipt.passedDatabases,7);assert.equal(receipt.databaseCheckpoints,525);
  assert.deepEqual(Object.keys(receipt.runtimes),nativeRuntimeIds);
  for(const [file,digest] of Object.entries({...receipt.inputs,...receipt.evidence})) {
    const p=path.resolve(root,file);assert(p.startsWith(path.resolve(root)+path.sep));assert.equal(hash(fs.readFileSync(p)),digest,`Order completion evidence changed: ${file}`);
  }
  assert.equal(receipt.concurrencyBaseline.path,p1ReceiptPath);assert.equal(receipt.firstFlowBaseline.path,nativeReceiptPath);
  for(const baseline of [receipt.concurrencyBaseline,receipt.firstFlowBaseline,receipt.schoolBaseline])assert.equal(hash(fs.readFileSync(path.join(root,baseline.path))),baseline.sha256,'Historical receipt changed');
  validateP1Receipt(JSON.parse(fs.readFileSync(path.join(root,p1ReceiptPath))),root);
  assert.equal(receipt.publishedFailures.length,1);
  const released=receipt.publishedFailures[0];assert.equal(released.runtime,'typescript');
  assert(receipt.evidence[released.verification]&&receipt.evidence[released.build]);
  const failure=JSON.parse(fs.readFileSync(path.join(root,released.verification)));
  const releaseBuild=JSON.parse(fs.readFileSync(path.join(root,released.build)));
  assert.equal(failure.status,'FAIL');assert.equal(failure.runtimeSource.kind,'release');assert.equal(releaseBuild.runtimeSource.kind,'release');
  assert.deepEqual(releaseBuild.executionFiles,failure.executionFiles);assert.equal(failure.cases['explicit-item-removal'].status,'FAIL');
  const removalFailure=failure.cases['explicit-item-removal'].controls.find(c=>c.name==='remove');
  assert.equal(removalFailure.status,'FAIL');assert(removalFailure.after.items.some(i=>i.sku_code==='SKU-PEN'&&i.version===-2));
  const failedRead=failure.logs.find(r=>r.label==='typescript-complete-remove-read-native');assert(failedRead);
  const failedText=fs.readFileSync(path.join(root,receipt.logDirectory,failedRead.log));assert.equal(hash(failedText),failedRead.sha256);
  assert.deepEqual(parseOrderReport(failedText.toString(),'complete-read').deleted,[],'Retain the published tombstone-read failure');
  const school=JSON.parse(fs.readFileSync(path.join(root,receipt.schoolBaseline.path)));
  const fixture=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/fixture.json'))),expectations=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/expectations.json')));
  const catalog=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/p1-complete/scenario-catalog.json')));
  assert.deepEqual(catalog.cases.map(c=>c.id),completionCases);assert.deepEqual(catalog.allowedTransitions,[[1001,1002],[1001,1003],[1002,1003]]);
  assert.deepEqual(catalog.auditReasons,{omission:completionAudits.omission,removal:completionAudits.remove,winner:completionAudits.winner,transition:completionAudits.transition});
  const discovery=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/p1-complete/discovery/manifest.json')));
  assert.equal(discovery.modelSha256,receipt.inputs['static/examples/order/model.xml']);assert.equal(discovery.evaluationSha256,receipt.inputs['static/examples/order/p1-complete/discovery/evaluation.log']);
  assert.deepEqual(discovery.runtimes.map(r=>r.language),nativeRuntimeIds.map(l=>l==='go'?'golang':l));
  for(const item of discovery.runtimes) {
    assert.equal(item.calls.length,item.language==='java'?14:13);assert.equal(new Set(item.calls.map(c=>c.command[1])).size,item.calls.length);
    for(const call of item.calls) {assert.equal(call.exitCode,0);assert.equal(call.sha256,receipt.inputs['static/examples/order/p1-complete/'+call.file]);}
  }
  for(const language of nativeRuntimeIds) {
    const item=receipt.runtimes[language],key=language==='go'?'golang':language;
    assert.equal(item.verification.qualification,['go','typescript'].includes(language)?'workspace-pending-release':'published-runtime');
    validateCompletionRun(item.build,item.verification,{fixture,expectations,
      readLog:file=>fs.readFileSync(path.join(root,receipt.logDirectory,file)),readBarrier:file=>fs.readFileSync(path.join(root,receipt.logDirectory,key,file))});
    for(const [file,digest] of Object.entries(item.build.inputs))assert.equal(digest,receipt.inputs[file]);
    for(const [file,digest] of Object.entries(item.build.applicationSources))assert.equal(digest,receipt.inputs[`static/examples/order/p1-complete/native/${language}/${file}`]);
    assert.equal(item.schoolQualification,school.runtimes[language].verification.qualification);
    assert.equal(item.generation.modelSha256,receipt.inputs['static/examples/order/model.xml']);
  }
}
