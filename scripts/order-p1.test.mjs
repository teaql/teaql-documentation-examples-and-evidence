import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {p1ReceiptPath,validateP1Run,validateP1Receipt} from './order-p1-contract.mjs';
import {parseWorker,assertWorkers,assertP1Snapshot,assertP1Graph} from './order-p1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file)));
const receipt=read(p1ReceiptPath),fixture=read('static/examples/order/fixture.json');
const expectations=read('static/examples/order/expectations.json');
const options=language=>({fixture,expectations,
  readLog:file=>fs.readFileSync(path.join(root,receipt.logDirectory,file)),
  readBarrier:file=>fs.readFileSync(path.join(root,receipt.logDirectory,language==='go'?'golang':language,file))});
const round=(language='java',scenario='concurrent-same')=>structuredClone(receipt.runtimes[language].verification.cases[scenario].rounds[0]);
test('replays all 77 native results, 49 barriers, SQL logs and independent snapshots',()=>validateP1Receipt(receipt,root));
test('rejects a receipt whose source fingerprint has drifted',()=>{
  const bad=structuredClone(receipt);bad.inputs['static/examples/order/p1/native/java/OrderCheck.java']='0'.repeat(64);
  assert.throws(()=>validateP1Receipt(bad,root),/evidence changed/);
});
test('rejects two workers sharing a process or missing the original version',()=>{
  for(const mutate of [r=>r.ready[1].pid=r.ready[0].pid,r=>r.ready[0].observedVersion=2]) {
    const r=round();mutate(r);assert.throws(()=>assertWorkers('concurrent-same',r.ready,r.results,fixture));
  }
});
test('does not confuse contention or generic provider errors with an optimistic conflict',()=>{
  for(const reason of ['version conflict: database locked','optimistic timeout','SQLITE_BUSY','provider disconnected']) {
    const r=round();r.results.find(w=>w.outcome==='conflict').conflictReason=reason;
    assert.throws(()=>assertWorkers('concurrent-same',r.ready,r.results,fixture));
  }
});
test('rejects two winners on one order and one loser on different orders',()=>{
  const same=round();Object.assign(same.results.find(r=>r.outcome==='conflict'),{outcome:'committed',conflictReason:''});
  assert.throws(()=>assertWorkers('concurrent-same',same.ready,same.results,fixture));
  const distinct=round('java','concurrent-distinct');Object.assign(distinct.results[1],{outcome:'conflict',conflictReason:'version conflict'});
  assert.throws(()=>assertWorkers('concurrent-distinct',distinct.ready,distinct.results,fixture));
});
test('rejects reloaded worker identity and cross-order note contamination',()=>{
  const r=round();r.results[0].observedVersion=2;assert.throws(()=>assertWorkers('concurrent-same',r.ready,r.results,fixture));
  const distinct=round('java','concurrent-distinct');distinct.results[1].target=distinct.results[0].target;
  assert.throws(()=>assertWorkers('concurrent-distinct',distinct.ready,distinct.results,fixture));
});
test('rejects unexpected item, amount, identity or unaffected timestamp writes',()=>{
  const original=round();const changes=assertWorkers('concurrent-same',original.ready,original.results,fixture);
  for(const mutate of [s=>s.items[0].quantity++,s=>s.orders[0].total_minor++,s=>s.orders[0].id++,s=>s.orders[2].update_time='changed',s=>s.statuses.pop()]) {
    const after=structuredClone(original.after);mutate(after);assert.throws(()=>assertP1Snapshot(original.before,after,changes));
  }
});
test('requires the exact fresh-process graph with winner version and unchanged items',()=>{
  const r=round();const changes=assertWorkers('concurrent-same',r.ready,r.results,fixture);
  r.readback[0].items[0].version++;assert.throws(()=>assertP1Graph(r.readback,fixture,changes));
});
test('rejects missing rounds, readiness checks and stale release ordering',()=>{
  const {build,verification}=receipt.runtimes.java;
  for(const mutate of [r=>r.cases['concurrent-same'].rounds.pop(),r=>r.cases['concurrent-same'].rounds[0].atBarrier.orders.pop(),r=>r.cases['stale-order'].rounds[0].winnerVerifiedAt='2999-01-01']) {
    const bad=structuredClone(verification);mutate(bad);assert.throws(()=>validateP1Run(build,bad,options('java')));
  }
});
test('rejects a stale rejection that changes the committed winner timestamp',()=>{
  const {build,verification}=receipt.runtimes.java;const bad=structuredClone(verification);
  bad.cases['stale-order'].rounds[0].winnerBeforeStale.orders[0].update_time='changed';
  assert.throws(()=>validateP1Run(build,bad,options('java')));
});
test('requires native completion and one unambiguous worker report',()=>{
  assert.throws(()=>parseWorker('ORDER_WORKER {}'));
  assert.throws(()=>parseWorker('ORDER_WORKER {}\nORDER_WORKER {}\nORDER_OK phase=worker'));
});
