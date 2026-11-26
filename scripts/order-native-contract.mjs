import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {orderCases,checkOrderReport,parseOrderReport,assertOrderSnapshots,auditReasons} from './order-evidence.mjs';
import {qualification} from './school-runtime-source.mjs';
export const nativeRuntimeIds=['java','rust','typescript','python','go','dotnet','swift'];
export const nativeReceiptPath='static/examples/order/evidence/native-sqlite-2026-10-27.json';
const sha=value=>createHash('sha256').update(value).digest('hex');
export function validateNativeRun(build,run,{fixture,expectations,readLog}) {
  assert.equal(build.status,'PASS');assert.equal(build.suite,'order');
  assert.equal(run.status,'PASS');assert.equal(run.provider,'SQLite');assert.equal(run.suite,'order');
  assert.equal(run.passed,8);assert.equal(run.total,8);assert.deepEqual(run.errors,[]);
  assert.deepEqual(Object.keys(run.cases).sort(),[...orderCases].sort(),'Missing Order case');
  assert.deepEqual(run.inputs,build.inputs,'Build and verification used different inputs');
  assert.deepEqual(run.executionFiles,build.executionFiles,'Executable changed after build');
  assert.deepEqual(run.runtimeSource,build.runtimeSource);
  assert.equal(run.qualification,qualification(build.runtimeSource));
  assert.equal(run.generatedFiles.status,'PASS');
  assert(Object.keys(build.inputs).length>=10 && Object.keys(build.executionFiles).length>0,'Missing input or executable fingerprints');
  if(build.runtimeSource.kind==='workspace') {
    assert.match(build.runtimeSource.commit,/^[a-f0-9]{40}$/);
    assert.match(build.runtimeSource.sourceSha256,/^[a-f0-9]{64}$/);
    assert(build.runtimeResolution,'Missing resolved workspace runtime identity');
  }
  const texts=new Map();
  for(const record of run.logs) {
    assert.equal(record.exitCode,0); const text=readLog(record.log);
    assert.equal(sha(text),record.sha256,`Native log changed: ${record.log}`);texts.set(record.log,text.toString());
  }
  const phaseLog=phase=>{
    const records=run.logs.filter(r=>r.label.endsWith('-'+phase)&&!r.label.includes('-database-')&&!r.label.includes('-clone-'));
    assert.equal(records.length,1,`Expected one isolated ${phase} native run`);
    const text=texts.get(records[0].log);assert(text.includes(`ORDER_OK phase=${phase}`));return text;
  };
  for(const scenario of orderCases) {
    assert.equal(run.cases[scenario].status,'PASS');
    assert.deepEqual(checkOrderReport(phaseLog(scenario),scenario,fixture,expectations),run.cases[scenario].result);
  }
  for(const [phase,reason] of [['seed',auditReasons.seed],['draft-edit',auditReasons.edit]]) {
    const text=phaseLog(phase);assert(text.includes(reason)&&text.includes('auditReason'),'Missing provider audit evidence');
  }
  assert.equal(run.rollbackControl.status,'PASS');
  const rollback=phaseLog('rollback-probe');
  assert.deepEqual(parseOrderReport(rollback,'rollback-probe'),run.rollbackControl.result);
  assert.equal(run.rollbackControl.result.rejected,true);
  assert.match(run.rollbackControl.result.reason,/ConcurrentModifyException|version|optimistic|conflict|stale|authoritative persisted state/i);
  assert(!/busy|locked|timeout/i.test(run.rollbackControl.result.reason));
  const writes=rollback.slice(rollback.indexOf('ORDER_GRAPH_ATTEMPT')).replaceAll('\\"','"');
  const rootWrite=writes.search(/UPDATE\s+["`]?customer_order_data["`]?\s/i),childWrite=writes.search(/UPDATE\s+["`]?order_item_data["`]?\s/i);
  assert(rootWrite>=0&&childWrite>rootWrite,'Missing root-before-child write evidence');
  assert.deepEqual(run.checkpoints.map(p=>p.phase),['bootstrap','bootstrap','seed','rollback-probe',...Array(6).fill('seed'),'edited','edited']);
  const snapshots=run.checkpoints.map(p=>p.snapshot);
  assertOrderSnapshots(snapshots[0],snapshots[1],'unchanged');
  assertOrderSnapshots(snapshots[2],snapshots[3],'rollback');
  for(let i=4;i<10;i++)assertOrderSnapshots(snapshots[2],snapshots[i],'unchanged');
  assertOrderSnapshots(snapshots[9],snapshots[10],'edit');assertOrderSnapshots(snapshots[10],snapshots[11],'unchanged');
  const dbLogs=run.logs.filter(r=>r.label.includes('-database-'));
  assert.equal(dbLogs.length,12,'Missing independent database checkpoints');
  dbLogs.forEach((record,index)=>assert.deepEqual(JSON.parse(texts.get(record.log)),snapshots[index]));
}
export function validateNativeReceipt(receipt,root) {
  assert.equal(receipt.stage,'native-sqlite-verified');
  assert.deepEqual(Object.keys(receipt.runtimes),nativeRuntimeIds);
  assert.equal(receipt.passedAssertions,56);assert.equal(receipt.totalAssertions,56);assert.equal(receipt.passedDatabases,7);
  for(const [file,hash] of Object.entries({...receipt.inputs,...receipt.evidence})) {
    const target=path.resolve(root,file);assert(target.startsWith(path.resolve(root)+path.sep));
    assert.equal(sha(fs.readFileSync(target)),hash,`Order receipt input/evidence changed: ${file}`);
  }
  const fixture=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/fixture.json')));
  const expectations=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/expectations.json')));
  for(const [language,item] of Object.entries(receipt.runtimes)) {
    validateNativeRun(item.build,item.verification,{fixture,expectations,readLog:file=>fs.readFileSync(path.join(root,receipt.logDirectory,file))});
    assert.equal(item.generation.modelSha256,receipt.inputs['static/examples/order/model.xml']);
    for(const [file,hash] of Object.entries(item.build.applicationSources))assert.equal(hash,receipt.inputs[`static/examples/order/native/${language}/${file}`]);
    for(const [file,hash] of Object.entries(item.build.inputs))assert.equal(hash,receipt.inputs[file]);
    assert.equal(item.schoolQualification,receipt.schoolQualifications[language]);
  }
  const school=JSON.parse(fs.readFileSync(path.join(root,receipt.schoolBaseline.path)));
  assert.equal(sha(fs.readFileSync(path.join(root,receipt.schoolBaseline.path))),receipt.schoolBaseline.sha256,'School baseline changed');
  for(const language of nativeRuntimeIds)assert.equal(receipt.schoolQualifications[language],school.runtimes[language].verification.qualification);
}
