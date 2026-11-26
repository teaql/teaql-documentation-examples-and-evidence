import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {completionReceiptPath,validateCompletionReceipt,validateCompletionRun} from './order-completion-contract.mjs';
import {assertCompletionSnapshot,expectedCompleteRead,checkTransitionResult,assertRemovalConflict} from './order-completion.mjs';
const root=path.resolve(import.meta.dirname,'..');
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file)));
const receipt=read(completionReceiptPath),java=receipt.runtimes.java;
const options={fixture:read('static/examples/order/fixture.json'),expectations:read('static/examples/order/expectations.json'),
  readLog:file=>fs.readFileSync(path.join(root,receipt.logDirectory,file)),
  readBarrier:file=>fs.readFileSync(path.join(root,receipt.logDirectory,'java',file))};
const control=name=>java.verification.cases['explicit-item-removal'].controls.find(c=>c.name===name);
test('replays all 91 cases, 525 database checkpoints, published failure and retained baselines',()=>validateCompletionReceipt(receipt,root));
test('keeps exact source identities and Go/TypeScript pending-release qualifications',()=>{
  for(const mutate of [r=>r.inputs['static/examples/order/p1-complete/native/java/OrderCheck.java']='0'.repeat(64),
    r=>r.runtimes.typescript.verification.qualification='published-runtime',r=>r.runtimes.go.verification.qualification='published-runtime',
    r=>r.publishedFailures=[],r=>r.concurrencyBaseline.sha256='0'.repeat(64)]) {
    const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>validateCompletionReceipt(bad,root));
  }
});
test('rejects deletion by omission, physical removal, wrong tombstone, total or identity',()=>{
  for(const [name,mutate] of [
    ['omission',s=>s.items.find(i=>i.sku_code==='SKU-PEN').version=-2],
    ['remove',s=>s.items=s.items.filter(i=>i.version>0)],
    ['remove',s=>s.items.find(i=>i.version<0).version=-1],
    ['remove',s=>s.items.find(i=>i.version<0).version=-3],
    ['remove',s=>s.items.find(i=>i.version<0).customer_order=0],
    ['remove',s=>s.orders[0].total_minor++],
    ['remove',s=>s.orders[2].update_time='changed'],
    ['remove-conflict',s=>s.orders[0].update_time='changed'],
    ['remove-conflict',s=>s.items.find(i=>i.product_name==='Pen (concurrent winner)').version=-3],
  ]) {
    const c=control(name),after=structuredClone(c.after);mutate(after);
    assert.throws(()=>assertCompletionSnapshot(c.before,after,{kind:name}));
  }
});
test('fresh normal reads exclude the tombstone and deleted reads retain its original version',()=>{
  const c=control('remove'),expected=expectedCompleteRead(c.after);
  assert.deepEqual(expected.deleted,[{sku:'SKU-PEN',version:-2}]);
  assert.equal(expected.graph[0].items.length,1);assert.equal(expected.graph[0].totalMinor,2500);
  const bad=structuredClone(java.verification);bad.cases['explicit-item-removal'].controls[1].readback.deleted=[];
  assert.throws(()=>validateCompletionRun(java.build,bad,options));
});
test('requires every state pair, unknown target, non-draft edit guards and fresh readbacks',()=>{
  const steps=java.verification.cases['state-transitions'].steps;
  const pairs=steps.filter(s=>!s.edit&&s.to!==9999).map(s=>`${s.result.from}:${s.to}`);
  assert.deepEqual([...pairs].sort(),[1001,1002,1003].flatMap(from=>[1001,1002,1003].map(to=>`${from}:${to}`)).sort());
  assert.equal(steps.filter(s=>s.edit).length,2);assert.equal(steps.filter(s=>s.to===9999).length,1);
  for(const mutate of [r=>r.cases['state-transitions'].steps.pop(),r=>r.cases['state-transitions'].steps[0].commit=true,
    r=>r.cases['state-transitions'].steps[4].result.reason='provider failed',r=>r.checkpoints.pop()]) {
    const bad=structuredClone(java.verification);mutate(bad);assert.throws(()=>validateCompletionRun(java.build,bad,options));
  }
  for(const s of steps) {
    checkTransitionResult(s.result,s.before,s);
    if(!s.commit) {const bad=structuredClone(s.after);bad.orders[0].version++;assert.throws(()=>assertCompletionSnapshot(s.before,bad,{kind:'unchanged'}));}
  }
  const cancelled=steps.find(s=>s.id==='cancelled-confirm');
  assert.throws(()=>assertCompletionSnapshot(cancelled.before,cancelled.after,{kind:'transition',target:cancelled.target,to:cancelled.to}));
});
test('requires a native stale deletion after the root write and rejects contention substitutes',()=>{
  const good='ORDER_REMOVAL_ATTEMPT\nUPDATE customer_order_data SET total_minor=2500\nUPDATE order_item_data SET version=-2';
  assertRemovalConflict({rejected:true,reason:'optimistic version conflict'},good);
  for(const reason of ['database locked version conflict','optimistic timeout','SQLITE_BUSY','provider disconnected'])
    assert.throws(()=>assertRemovalConflict({rejected:true,reason},good));
  for(const log of ['ORDER_REMOVAL_ATTEMPT\nUPDATE order_item_data SET version=-2',
    'ORDER_REMOVAL_ATTEMPT\nUPDATE order_item_data SET version=-2\nUPDATE customer_order_data SET total_minor=2500'])
    assert.throws(()=>assertRemovalConflict({rejected:true,reason:'version conflict'},log));
});
test('independent read-only SQLite oracle rejects corrupted deletion and state snapshots',()=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'order-completion-oracle-'));
  const python=(args)=>{const r=spawnSync('python3',args,{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r;};
  try {
    const database=path.join(directory,'check.sqlite'),snapshot=path.join(directory,'snapshot.json'),before=path.join(directory,'before.json'),plan=path.join(directory,'plan.json');
    for(const [entry,operation,mutations] of [
      [control('remove'),{kind:'remove'},["DELETE FROM order_item_data WHERE version<0","UPDATE order_item_data SET version=-1 WHERE version<0","UPDATE customer_order_data SET total_minor=3850 WHERE total_minor=2500"]],
      [java.verification.cases['state-transitions'].steps[1],{kind:'transition',target:'ORD-2026-1001',to:1002},["UPDATE customer_order_data SET order_status=1003 WHERE order_status=1002","UPDATE order_item_data SET quantity=9 WHERE id=1"]],
      [java.verification.cases['state-transitions'].steps[3],{kind:'unchanged'},["UPDATE customer_order_data SET version=version+1 WHERE id=1","UPDATE customer_order_data SET order_note='changed' WHERE id=2"]],
    ]) {
      if(fs.existsSync(database))fs.unlinkSync(database);
      fs.writeFileSync(snapshot,JSON.stringify(entry.after));fs.writeFileSync(before,JSON.stringify(entry.before));fs.writeFileSync(plan,JSON.stringify(operation));
      python(['-c',`import sqlite3,json,sys
s=json.load(open(sys.argv[1]));c=sqlite3.connect(sys.argv[2])
for group,table in [('roots','commerce_platform_data'),('statuses','order_status_data'),('orders','customer_order_data'),('items','order_item_data')]:
 fields=list(s[group][0]);c.execute('CREATE TABLE '+table+' ('+','.join('"'+f+'"' for f in fields)+')')
 c.executemany('INSERT INTO '+table+' VALUES ('+','.join('?' for f in fields)+')',[[r[f] for f in fields] for r in s[group]])
c.commit();c.close()`,snapshot,database]);
      const oracle=()=>spawnSync('python3',[path.join(root,'static/examples/order/p1-complete/check_database.py'),database,before,plan],{encoding:'utf8'});
      const original=fs.readFileSync(database),good=oracle();assert.equal(good.status,0,good.stderr);assert.deepEqual(fs.readFileSync(database),original,'Oracle changed the database');
      for(const sql of mutations) {
        fs.writeFileSync(database,original);python(['-c','import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);c.execute(sys.argv[2]);c.commit();c.close()',database,sql]);
        assert.notEqual(oracle().status,0,'Corrupt persistence passed the oracle');
      }
    }
  } finally {fs.rmSync(directory,{recursive:true,force:true});}
});
