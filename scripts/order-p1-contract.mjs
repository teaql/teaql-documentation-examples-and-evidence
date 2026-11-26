import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {validateNativeRun,validateNativeReceipt,nativeReceiptPath,nativeRuntimeIds} from './order-native-contract.mjs';
import {orderCases,parseOrderReport} from './order-evidence.mjs';
import {p1Cases,p1Rounds,p1Audit,parseWorker,assertWorkers,assertP1Snapshot,assertP1Graph} from './order-p1.mjs';
export const p1ReceiptPath='static/examples/order/p1/evidence/native-sqlite-2026-10-27.json';
const hash=data=>createHash('sha256').update(data).digest('hex');
export function validateP1Run(build,run,{fixture,expectations,readLog,readBarrier}) {
  assert.equal(build.suite,'order-p1');assert.equal(run.suite,'order-p1');
  assert.equal(run.status,'PASS');assert.equal(run.passed,11);assert.equal(run.total,11);
  assert.deepEqual(Object.keys(run.cases).sort(),[...orderCases,...p1Cases].sort());
  // Reuse the first-flow acceptance without changing its dated implementation or receipt.
  validateNativeRun({...build,suite:'order'},{...run,suite:'order',passed:8,total:8,
    cases:Object.fromEntries(orderCases.map(id=>[id,run.cases[id]])),
    checkpoints:run.checkpoints.filter(c=>!c.phase.includes('/')),
    logs:run.logs.filter(r=>!r.label.includes('-p1-'))},{fixture,expectations,readLog});
  const text=new Map();
  for(const record of run.logs) {
    assert.equal(record.exitCode,0);const data=readLog(record.log);assert.equal(hash(data),record.sha256);text.set(record.log,data.toString());
  }
  const exactLog=label=>{
    const records=run.logs.filter(r=>r.label===label);assert.equal(records.length,1,`Missing/duplicate command ${label}`);
    return text.get(records[0].log);
  };
  const language=run.logs.find(r=>r.label.endsWith('-bootstrap')).label.split('-')[0];
  const seed=run.checkpoints.find(c=>c.phase==='seed').snapshot;
  let count=0;
  for(const scenario of p1Cases) {
    const entry=run.cases[scenario];assert.equal(entry.status,'PASS');assert.equal(entry.rounds.length,p1Rounds[scenario]);
    for(const [index,round] of entry.rounds.entries()) {
      assert.equal(round.round,index+1);assert.equal(round.status,'PASS');
      assert.equal(new Set(round.ready.map(r=>r.pid)).size,2);
      assert.deepEqual(round.before,seed);assert.deepEqual(round.atBarrier,seed);
      const prefix=`${language}-p1-${scenario}-${index+1}`;
      const results=['a','b'].map(name=>{
        const log=exactLog(prefix+'-worker-'+name);
        assert(log.includes(p1Audit)&&log.includes('auditReason'));
        assert.match(log.replaceAll('\\"','"'),/UPDATE\s+["`]?customer_order_data["`]?\s/i);
        return parseWorker(log);
      });
      assert.deepEqual(results,round.results);
      const changes=assertWorkers(scenario,round.ready,results,fixture);
      assertP1Snapshot(seed,round.after,changes);assert.deepEqual(round.afterRead,round.after);assertP1Graph(round.readback,fixture,changes);
      const phases=['before','barrier',...(scenario==='stale-order'?['winner']:[]),'after','readback'];
      const snapshots=[round.before,round.atBarrier,...(scenario==='stale-order'?[round.winnerBeforeStale]:[]),round.after,round.afterRead];
      for(const [i,phase] of phases.entries()) {
        const checkpoint=run.checkpoints.filter(c=>c.phase===`${scenario}/${index+1}/${phase}`);assert.equal(checkpoint.length,1);
        assert.deepEqual(checkpoint[0].snapshot,snapshots[i]);assert.deepEqual(JSON.parse(exactLog(prefix+'-database-'+phase)),snapshots[i]);count++;
      }
      if(scenario==='stale-order') {
        assert.deepEqual(round.winnerBeforeStale,round.after);
        assert.deepEqual(round.releases.map(r=>r.file),['b.release','a.release']);
        assert(Date.parse(round.winnerVerifiedAt)>=Date.parse(round.releases[0].at));
        assert(Date.parse(round.releases[1].at)>=Date.parse(round.winnerVerifiedAt));
      } else assert.deepEqual(round.releases.map(r=>r.file),['release']);
      assert(Number.isFinite(Date.parse(round.bothReadyAt)));
      assert(round.releases.every(r=>Date.parse(r.at)>=Date.parse(round.bothReadyAt)));
      const folder=path.dirname(round.database);
      for(const [i,name] of ['a','b'].entries())assert.deepEqual(JSON.parse(readBarrier(path.join(folder,name+'.ready'))),round.ready[i]);
      for(const release of round.releases)assert.deepEqual(JSON.parse(readBarrier(path.join(folder,release.file))),{at:release.at});
      const reads=run.logs.filter(r=>r.label===language+'-p1-read'&&r.environment.ORDER_DATABASE.endsWith(round.database));
      assert.equal(reads.length,1);assert.deepEqual(parseOrderReport(text.get(reads[0].log),'p1-read'),round.readback);
    }
  }
  assert.equal(count,29);assert.equal(run.checkpoints.length,41);
  assert.equal(run.logs.filter(r=>r.label.includes('-database-')).length,41);
}
export function validateP1Receipt(receipt,root) {
  assert.equal(receipt.stage,'order-p1-native-sqlite-verified');
  assert.equal(receipt.passedAssertions,77);assert.equal(receipt.totalAssertions,77);assert.equal(receipt.passedDatabases,7);
  assert.equal(receipt.newP1Assertions,21);assert.equal(receipt.workerRounds,49);
  assert.deepEqual(Object.keys(receipt.runtimes),nativeRuntimeIds);
  for(const [file,digest] of Object.entries({...receipt.inputs,...receipt.evidence})) {
    const target=path.resolve(root,file);assert(target.startsWith(path.resolve(root)+path.sep));assert.equal(hash(fs.readFileSync(target)),digest,`P1 evidence changed: ${file}`);
  }
  assert.equal(receipt.firstFlowBaseline.path,nativeReceiptPath);
  const old=fs.readFileSync(path.join(root,nativeReceiptPath));assert.equal(hash(old),receipt.firstFlowBaseline.sha256);validateNativeReceipt(JSON.parse(old),root);
  const school=fs.readFileSync(path.join(root,receipt.schoolBaseline.path));assert.equal(hash(school),receipt.schoolBaseline.sha256);
  const fixture=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/fixture.json')));
  const expectations=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/expectations.json')));
  const catalog=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/p1/scenario-catalog.json')));
  assert.deepEqual(catalog.cases.map(c=>c.id),p1Cases);
  assert.deepEqual(Object.fromEntries(catalog.cases.map(c=>[c.id,c.rounds])),p1Rounds);
  assert.equal(catalog.writeField,'order_note');assert.equal(catalog.auditReason,p1Audit);
  const discovery=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/p1/discovery/manifest.json')));
  assert.equal(discovery.modelSha256,receipt.inputs['static/examples/order/model.xml']);
  assert.equal(discovery.evaluationSha256,receipt.inputs['static/examples/order/p1/discovery/evaluation.log']);
  assert.deepEqual(discovery.runtimes.map(r=>r.language),nativeRuntimeIds.map(l=>l==='go'?'golang':l));
  for(const item of discovery.runtimes) {
    assert.equal(item.calls.length,5);
    assert.deepEqual(item.calls.map(c=>c.command[1]),['query/customer_order','update/customer_order','expression/customer_order','query/customer_order.order_number','query/customer_order.order_note'].map(scope=>item.language+'-assist-'+scope));
    for(const call of item.calls) {assert.equal(call.exitCode,0);assert.equal(call.sha256,receipt.inputs['static/examples/order/p1/'+call.file]);}
  }
  for(const language of nativeRuntimeIds) {
    const item=receipt.runtimes[language],key=language==='go'?'golang':language;
    validateP1Run(item.build,item.verification,{fixture,expectations,
      readLog:file=>fs.readFileSync(path.join(root,receipt.logDirectory,file)),
      readBarrier:file=>fs.readFileSync(path.join(root,receipt.logDirectory,key,file))});
    for(const [file,digest] of Object.entries(item.build.inputs))assert.equal(digest,receipt.inputs[file]);
    for(const [file,digest] of Object.entries(item.build.applicationSources))assert.equal(digest,receipt.inputs[`static/examples/order/p1/native/${language}/${file}`]);
    assert.equal(item.schoolQualification,JSON.parse(school).runtimes[language].verification.qualification);
    assert.equal(item.generation.modelSha256,receipt.inputs['static/examples/order/model.xml']);
  }
}
