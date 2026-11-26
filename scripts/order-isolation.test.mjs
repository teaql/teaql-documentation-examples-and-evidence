import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';
import {isolationReceiptPath,validateIsolationReceipt,validateIsolationRun} from './order-isolation-contract.mjs';
import {checkIsolationResult,checkIsolationSQL,expectedIsolationSnapshot,resolveProbe,isolationCatalog} from './order-isolation.mjs';
const root=path.resolve(import.meta.dirname,'..'),read=f=>JSON.parse(fs.readFileSync(path.join(root,f))),receipt=read(isolationReceiptPath),java=receipt.runtimes.java,run=java.verification;
const steps=run.cases['tenant-isolation'].steps,seed=run.checkpoints[1].snapshot,options={readLog:f=>fs.readFileSync(path.join(root,receipt.logDirectory,f)),readFile:f=>fs.readFileSync(path.join(root,receipt.logDirectory,'java',f))};
const probe=id=>structuredClone(steps.find(s=>s.id===id));const log=id=>options.readLog(run.logs.find(l=>l.label===`java-isolation-${id}-native`).log).toString();
const original=step=>{const value=structuredClone(step);delete value.readback;return value;};
test('replays seven isolation cases, 350 SQLite checks, local model/generator and retained core/School evidence',()=>validateIsolationReceipt(receipt,root));
test('retains local-only discovery, exact model revision and five pending runtime identities',()=>{
 for(const mutate of [r=>r.freshOnlineEvaluation=true,r=>r.discoveryMode='online-generation',r=>r.coreBaseline.sha256='0'.repeat(64),r=>r.runtimes.typescript.verification.qualification='published-runtime',r=>r.runtimes.dotnet.build.runtimeSource.sourceSha256='0'.repeat(64)]){const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>validateIsolationReceipt(bad,root));}
});
test('same buyer and business keys in another tenant cannot contaminate lists, detail or aggregates',()=>{
 const a=probe('list-a'),b=probe('list-b'),c=probe('list-c'),sum=probe('summary-a');
 for(const replacement of [b.result.rows,c.result.rows]){const bad=structuredClone(a.result);bad.rows=replacement;assert.throws(()=>checkIsolationResult(bad,seed,a));}
 const bad=structuredClone(sum.result);bad.count=8;bad.amount=30800;assert.throws(()=>checkIsolationResult(bad,seed,sum));
 const key=probe('scoped-business-key');key.result.rows[0]=c.result.rows[0];assert.throws(()=>checkIsolationResult(key.result,seed,key));
});
test('foreign and nonexistent IDs have the same non-disclosing result; owned item relations remain exact',()=>{
 for(const id of ['foreignBuyer-detail','foreignTenant-detail','missing-order','foreign-parent-item','foreign-item','foreign-item-write']){const p=probe(id);checkIsolationResult(p.result,seed,p);assert.throws(()=>checkIsolationResult({...p.result,id:123},seed,p));}
 const own=probe('own-item'),foreign=probe('list-c').result.rows[0].items;own.result.rows[0].items=foreign;assert.throws(()=>checkIsolationResult(own.result,seed,own));
});
test('forged scope, unauthenticated, read-only, forbidden-field and invalid-bound probes reject before provider access',()=>{
 for(const step of steps.filter(s=>s.code!=='OK'&&s.code!=='NOT_FOUND')){
  const text=log(step.id);checkIsolationSQL(text,step);
  assert.throws(()=>checkIsolationSQL(text+'\nSELECT * FROM customer_order_data WHERE commerce_platform=1 AND buyer_reference=\'BUYER-A\'',step));
  assert.throws(()=>checkIsolationResult({code:'OK'},seed,step));
 }
});
test('retained sets require separate buyer/tenant builds and a genuine return-to-scope hit',()=>{
 const p=probe('cache-switch');for(const mutate of [r=>r.pages[1].plan='ID_SET_HIT',r=>r.pages[2].rows=r.pages[0].rows,r=>r.pages[3].plan='ID_SET_BUILD',r=>r.pages[0].total=8]){const bad=structuredClone(p.result);mutate(bad);assert.throws(()=>checkIsolationResult(bad,seed,p));}
});
test('allowed writes cannot alter children, other buyers, other tenants, amounts or unrelated timestamps',()=>{
 const p=original(probe('authorized-note-write'));expectedIsolationSnapshot(seed,p.after,p);
 for(const mutate of [s=>s.items[0].version++,s=>s.orders[2].order_note='leaked',s=>s.orders[4].buyer_reference='BUYER-B',s=>s.orders[0].total_minor=1,s=>s.roots[1].update_time='changed']){const bad=structuredClone(p.after);mutate(bad);assert.throws(()=>expectedIsolationSnapshot(seed,bad,p));}
 const item=original(probe('authorized-item-write'));item.after.items.find(i=>i.id===item.mutation.id).customer_order=seed.orders[4].id;assert.throws(()=>expectedIsolationSnapshot(seed,item.after,item));
});
test('every pre-write Order SELECT needs both predicates; internal post-write readback is limited to the admitted ID',()=>{
 const p=probe('list-a'),text=log(p.id);checkIsolationSQL(text,p);
 assert.throws(()=>checkIsolationSQL(text.replace(/commerce_platform/gi,'other_root'),p));assert.throws(()=>checkIsolationSQL(text.replace(/buyer_reference/gi,'other_buyer'),p));
 const note=original(probe('authorized-note-write')),write=log(note.id);checkIsolationSQL(write,note);
 assert.throws(()=>checkIsolationSQL(write+'\nSELECT * FROM customer_order_data WHERE id = 999999',note));
});
test('replay rejects missing probes, altered request scope, weakened codes, lost cache steps or missing fresh readbacks',()=>{
 for(const mutate of [r=>r.cases['tenant-isolation'].steps.pop(),r=>r.checkpoints.pop(),r=>r.cases['tenant-isolation'].steps.find(s=>s.id==='foreignTenant-detail').code='OK',r=>r.cases['tenant-isolation'].steps.find(s=>s.id==='authorized-item-write').readback=null,r=>r.cases['tenant-isolation'].steps.find(s=>s.id==='cache-switch').result.pages.pop()]){const bad=structuredClone(run);mutate(bad);assert.throws(()=>validateIsolationRun(java.build,bad,options));}
});
test('SQLite oracle independently detects tenant/child leakage and does not change database bytes',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'order-isolation-oracle-'));
 try{
  const database=path.join(folder,'check.sqlite'),snapshot=path.join(folder,'snapshot.json'),spec=path.join(folder,'spec.json'),result=path.join(folder,'result.json');fs.writeFileSync(snapshot,JSON.stringify(seed));
  const setup=spawnSync('python3',['-c',`import sqlite3,json,sys
s=json.load(open(sys.argv[1]));c=sqlite3.connect(sys.argv[2])
for group,table in [('roots','commerce_platform_data'),('statuses','order_status_data'),('orders','customer_order_data'),('items','order_item_data')]:
 fields=list(s[group][0]);c.execute('CREATE TABLE '+table+' ('+','.join('"'+f+'"' for f in fields)+')')
 c.executemany('INSERT INTO '+table+' VALUES ('+','.join('?' for f in fields)+')',[[r[f] for f in fields] for r in s[group]])
c.commit();c.close()`,snapshot,database],{encoding:'utf8'});assert.equal(setup.status,0,setup.stderr);
  const bytes=fs.readFileSync(database),oracle=()=>spawnSync('python3',[path.join(root,'static/examples/order/p2-isolation/check_database.py'),database,'check',snapshot,spec,result],{encoding:'utf8'});
  for(const [id,mutate] of [['list-a',r=>r.rows=probe('list-c').result.rows],['summary-a',r=>r.amount=30800],['own-item',r=>r.rows[0].items=probe('list-b').result.rows[0].items],['cache-switch',r=>r.pages[2]=r.pages[0]]]){
   const p=probe(id);fs.writeFileSync(spec,JSON.stringify(p));fs.writeFileSync(result,JSON.stringify(p.result));let checked=oracle();assert.equal(checked.status,0,checked.stderr);const bad=structuredClone(p.result);mutate(bad);fs.writeFileSync(result,JSON.stringify(bad));assert.notEqual(oracle().status,0);
  }
  assert.deepEqual(fs.readFileSync(database),bytes);
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});

test('verified isolation revision updates the original trusted-policy roadmap row',()=>{
 const doc=fs.readFileSync(path.join(root,'docs/core/getting-started/order-workflow.md'),'utf8');
 const rows=doc.split('\n').filter(line=>line.startsWith('| P2 | Buyer and tenant isolation |'));
 assert.equal(rows.length,1);assert.match(rows[0],/\| Isolation v1\.1\.0 \| 7\/7 PASS \|$/);
});
