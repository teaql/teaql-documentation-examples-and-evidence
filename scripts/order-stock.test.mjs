import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawnSync} from 'node:child_process';
import {stockReceiptPath,validateStockRun,validateStockReceipt,checkStockScopeSQL} from './order-stock-contract.mjs';
import {checkStockResult,checkStockSQL,expectedStockSnapshot,assertStockRace} from './order-stock.mjs';
const root=path.resolve(import.meta.dirname,'..'),receipt=JSON.parse(fs.readFileSync(path.join(root,stockReceiptPath))),item=receipt.runtimes.java,run=item.verification,cell=run.cases['inventory-reservation'],seed=run.checkpoints[1].snapshot;
const options={readLog:f=>fs.readFileSync(path.join(root,receipt.logDirectory,f)),readFile:f=>fs.readFileSync(path.join(root,receipt.logDirectory,'java',f))};
const step=id=>structuredClone(cell.steps.find(s=>s.id===id)),log=id=>options.readLog(run.logs.find(l=>l.label===`java-stock-${id}-native`).log).toString();
test('replays 7/7 stock cases, 392 SQLite checkpoints, 42 independent process races and every retained baseline',()=>validateStockReceipt(receipt,root));
test('retains local-only discovery, revised model and all five pending runtime identities',()=>{
 for(const mutate of [r=>r.freshOnlineEvaluation=true,r=>r.discoveryMode='online-generation',r=>r.previousBaseline.sha256='0'.repeat(64),r=>r.runtimes.go.verification.qualification='published-runtime',r=>r.runtimes.python.build.runtimeSource.sourceSha256='0'.repeat(64)]){const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>validateStockReceipt(bad,root));}
});
test('oversell requires exactly one winner and one native version conflict followed by insufficient stock',()=>{
 const race=structuredClone(cell.rounds[0]);assertStockRace(race);
 for(const mutate of [r=>r.workers.forEach(w=>w.result.code='RESERVED'),r=>r.workers.find(w=>w.result.code==='OUT_OF_STOCK').result.conflicts=0,r=>r.workers[1].ready.pid=r.workers[0].ready.pid,r=>r.workers[0].ready.available=4,r=>r.workers[0].ready.rootVersion++,r=>r.workers.find(w=>w.result.code==='OUT_OF_STOCK').result.conflictReasons=['SQLITE_BUSY: database is locked']]){const bad=structuredClone(race);mutate(bad);assert.throws(()=>assertStockRace(bad));}
});
test('duplicate race must replay the same durable ID and write once',()=>{
 const race=structuredClone(cell.rounds[3]);assertStockRace(race);const bad=structuredClone(race);bad.workers.find(w=>w.result.code==='REPLAY').result.receiptId++;assert.throws(()=>assertStockRace(bad));
 const replay=step('replay');checkStockResult(replay.result,'REPLAY',replay.options);assert.throws(()=>checkStockResult({...replay.result,receiptId:null},'REPLAY',replay.options));assert.throws(()=>checkStockSQL(log('replay')+'\nUPDATE inventory_data SET available_quantity=0',replay.result));
});
test('same-key changed payloads reject before stock or Order state rules; other buyer/tenant keys remain scoped',()=>{
 for(const id of ['changed-quantity','changed-order','changed-sku']){const s=step(id);assert.equal(s.result.code,'IDEMPOTENCY_CONFLICT');checkStockSQL(log(id),s.result);assert.throws(()=>checkStockResult({...s.result,code:'REPLAY'},s.code));}
 assert.equal(step('scoped-key-b').result.code,'OUT_OF_STOCK');assert.equal(step('scoped-key-c').result.code,'RESERVED');const bad=structuredClone(run);bad.cases['inventory-reservation'].steps.find(s=>s.id==='scoped-key-b').session='a';assert.throws(()=>validateStockRun(item.build,bad,options));
});
test('late receipt fault requires real earlier Order and inventory updates, failed INSERT and exact rollback',()=>{
 const s=step('rollback'),text=log('rollback');checkStockSQL(text,s.result,{rollback:true});expectedStockSnapshot(seed,s.after,[]);
 for(const table of ['customer_order','inventory','commerce_platform'])assert.throws(()=>checkStockSQL(text.replaceAll('UPDATE '+table+'_data','OMITTED '+table+'_data'),s.result,{rollback:true}));
 assert.throws(()=>checkStockSQL('ORDER_STOCK_BEGIN\nINSERT INTO stock_reservation_data VALUES(1)\n'+text,s.result,{rollback:true}));
 const changed=structuredClone(s.after);changed.inventory[0].available_quantity--;assert.throws(()=>expectedStockSnapshot(seed,changed,[]));assert.equal(step('retry-after-rollback').result.code,'RESERVED');
});
test('all business guard rejections precede provider access; admitted SELECTs retain trusted predicates',()=>{
 for(const s of cell.steps.filter(s=>s.result.attempts===0)){checkStockSQL(log(s.id),s.result);assert.throws(()=>checkStockSQL(log(s.id)+'\nSELECT * FROM inventory_data',s.result));}
 const text=log('reserve');checkStockScopeSQL(text,seed,'a');for(const field of ['tenant_key','buyer_reference','sku_code','request_key'])assert.throws(()=>checkStockScopeSQL(text.replaceAll(field,'unscoped_field'),seed,'a'));
});
test('stock conservation cannot hide mutations to prices, items, controls, tenant ownership or replay snapshots',()=>{
 const s=step('reserve');expectedStockSnapshot(seed,s.after,s.commits);
 for(const mutate of [x=>x.items[0].quantity++,x=>x.orders[0].total_minor++,x=>x.inventory.find(i=>i.sku_code==='SKU-CONTROL').reserved_quantity++,x=>x.roots[1].version++,x=>x.reservations[0].buyer_reference='BUYER-B',x=>x.reservations[0].quantity++,x=>x.reservations.push(x.reservations[0]),x=>x.orders[1].update_time='changed']){const bad=structuredClone(s.after);mutate(bad);assert.throws(()=>expectedStockSnapshot(seed,bad,s.commits));}
});
test('run replay rejects missing negative controls, races, waiting checkpoints, changed requests or durable IDs',()=>{
 for(const mutate of [r=>r.cases['inventory-reservation'].steps.pop(),r=>r.cases['inventory-reservation'].rounds.pop(),r=>r.checkpoints.pop(),r=>r.cases['inventory-reservation'].rounds[0].waiting.inventory[0].available_quantity--,r=>r.cases['inventory-reservation'].steps[0].request.quantity=5,r=>r.cases['inventory-reservation'].steps.find(s=>s.id==='replay-new-process').result.receiptId++]){const bad=structuredClone(run);mutate(bad);assert.throws(()=>validateStockRun(item.build,bad,options));}
});
test('independent SQLite oracle detects overselling and invalid receipts while leaving database bytes unchanged',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'order-stock-oracle-'));
 try{const database=path.join(folder,'check.sqlite'),snapshot=path.join(folder,'snapshot.json'),committed=step('reserve').after;fs.writeFileSync(snapshot,JSON.stringify(committed));
 const setup=spawnSync('python3',['-c',`import json,sqlite3,sys
s=json.load(open(sys.argv[1]));c=sqlite3.connect(sys.argv[2])
for group,table in [('roots','commerce_platform'),('statuses','order_status'),('orders','customer_order'),('items','order_item'),('inventory','inventory'),('reservations','stock_reservation')]:
 fields=list(s[group][0]);c.execute('CREATE TABLE '+table+'_data ('+','.join('"'+f+'"' for f in fields)+')')
 c.executemany('INSERT INTO '+table+'_data VALUES ('+','.join('?' for f in fields)+')',[[r[f] for f in fields] for r in s[group]])
c.commit();c.close()`,snapshot,database],{encoding:'utf8'});assert.equal(setup.status,0,setup.stderr);
 const oracle=()=>spawnSync('python3',[path.join(root,'static/examples/order/p2-stock/check_database.py'),database,'check'],{encoding:'utf8'});const bytes=fs.readFileSync(database);assert.equal(oracle().status,0);assert.deepEqual(fs.readFileSync(database),bytes);
 for(const sql of ['UPDATE inventory_data SET available_quantity=-1 WHERE sku_code=\'SKU-WIDGET\'','UPDATE stock_reservation_data SET buyer_reference=\'BUYER-B\'','UPDATE stock_reservation_data SET quantity=3','UPDATE commerce_platform_data SET reservation_sequence=7','UPDATE order_item_data SET quantity=1']){fs.writeFileSync(database,bytes);const mutated=spawnSync('python3',['-c','import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);c.execute(sys.argv[2]);c.commit();c.close()',database,sql]);assert.equal(mutated.status,0);const changed=fs.readFileSync(database);assert.notEqual(oracle().status,0);assert.deepEqual(fs.readFileSync(database),changed);}
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('seven language docs link stock sources and retain the School baseline and release qualifications',()=>{
 const doc=fs.readFileSync(path.join(root,'docs/core/getting-started/order-workflow.md'),'utf8');assert(doc.includes('{#inventory-reservation}'));assert.match(doc,/\| Stock v1\.2\.0 \| 7\/7 PASS \|/);
 for(const language of ['java','rust','typescript','python','go','dotnet','swift']){const source=fs.readFileSync(path.join(root,'docs/languages',language,'scenarios.md'),'utf8');assert(source.includes('/examples/order/p2-stock/native/'+language+'/'));assert(source.includes('/examples/school/advanced/'));assert(source.includes('/examples/order/p2-stock/evidence/native-sqlite-2026-10-28.json'));assert(source.includes('pending'));}
});
