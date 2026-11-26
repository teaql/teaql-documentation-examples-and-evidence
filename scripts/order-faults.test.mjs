import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawnSync} from 'node:child_process';
import {faultsReceiptPath,validateFaultsRun,validateFaultsReceipt} from './order-faults-contract.mjs';import {checkFaultsResult,checkFaultsLog} from './order-faults.mjs';import {expectedStockSnapshot} from './order-stock.mjs';
const root=path.resolve(import.meta.dirname,'..'),receipt=JSON.parse(fs.readFileSync(path.join(root,faultsReceiptPath))),item=receipt.runtimes.java,run=item.verification,cell=run.cases['transaction-lifecycle'],seed=run.checkpoints[1].snapshot;
const options={readLog:f=>fs.readFileSync(path.join(root,receipt.logDirectory,f)),readFile:f=>fs.readFileSync(path.join(root,receipt.logDirectory,'java',f))};
const record=id=>structuredClone(cell.runs.find(r=>r.id===id)),log=id=>options.readLog(run.logs.find(l=>l.label===`java-faults-${id}-native`).log).toString();
test('replays seven lifecycle scopes, 315 SQLite snapshots, 147 lock probes and every immutable historical receipt',()=>validateFaultsReceipt(receipt,root));
test('retains Java published failure, workspace class fingerprints and old published scopes separately',()=>{
 const previous=JSON.parse(fs.readFileSync(path.join(root,receipt.previousBaseline.path)));assert.equal(previous.runtimes.java.build.runtimeSource.kind,'release');assert.equal(receipt.runtimes.java.build.runtimeSource.kind,'workspace');assert.equal(previous.runtimes.java.verification.qualification,'published-runtime');
 for(const mutate of [r=>r.publishedFailures=[],r=>r.runtimes.java.verification.qualification='published-runtime',r=>r.runtimes.java.build.runtimeResolution.classes['io/teaql/provider/jdbc/JdbcSqlExecutor.class']='0'.repeat(64),r=>r.runtimes.python.verification.qualification='published-runtime',r=>r.previousBaseline.sha256='0'.repeat(64)]){const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>validateFaultsReceipt(bad,root));}
});
test('fresh online discovery or regenerated-source claims cannot replace retained exact-model evidence',()=>{
 for(const mutate of [r=>r.freshOnlineEvaluation=true,r=>r.freshGeneration=true,r=>r.discoveryMode='online-generation',r=>r.inputs['static/examples/order/p2-faults/model.xml']='0'.repeat(64)]){const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>validateFaultsReceipt(bad,root));}
});
test('native cancellation is required before admission and after real writes',()=>{
 for(const id of ['pre-cancel','cancel-1','cancel-2','cancel-3']){const r=record(id);checkFaultsResult(r.result,r.mode);checkFaultsLog(log(id),r.result);const bad=structuredClone(r.result);bad.first.type='NetworkError';bad.first.error='Deadline exceeded';assert.throws(()=>checkFaultsResult(bad,r.mode));}
 const r=record('pre-cancel');assert.throws(()=>checkFaultsLog(log(r.id).replace('ORDER_FAULT_BEGIN','ORDER_FAULT_BEGIN\nSELECT * FROM inventory_data'),r.result));
 const active=record('cancel-1');assert.throws(()=>checkFaultsLog(log(active.id).replaceAll('UPDATE inventory_data','OMITTED inventory_data'),active.result));assert.throws(()=>checkFaultsLog(log(active.id).replace('ORDER_FAULT_RECOVERY','INSERT INTO stock_reservation_data VALUES(1)\nORDER_FAULT_RECOVERY'),active.result));assert.equal(active.first.interruptCleared,true);
});
test('provider failure must occur after all business updates and retain its native trigger reason',()=>{
 const r=record('provider-1'),text=log(r.id);checkFaultsLog(text,r.result);for(const table of ['commerce_platform','customer_order','inventory'])assert.throws(()=>checkFaultsLog(text.replaceAll('UPDATE '+table+'_data','MISSING '+table+'_data'),r.result));const bad=structuredClone(r.result);bad.first={code:'PROVIDER_FAILED',pid:r.first.pid,error:'generic failure'};assert.throws(()=>checkFaultsResult(bad,'provider'));
});
test('COMMIT failure needs a real reader, successful prior INSERT, native commit attempt and unchanged storage',()=>{
 const r=record('commit-1');checkFaultsLog(log(r.id),r.result);expectedStockSnapshot(seed,r.failed,[]);assert.equal(r.reader.exitCode,0);assert.equal(r.lockHeld.writeLock,'held');assert.equal(r.lockReleased.writeLock,'available');
 for(const mutate of [x=>x.cases['transaction-lifecycle'].runs.find(r=>r.id==='commit-1').reader=null,x=>x.cases['transaction-lifecycle'].runs.find(r=>r.id==='commit-1').first.events=x.cases['transaction-lifecycle'].runs.find(r=>r.id==='commit-1').first.events.filter(e=>e.event!=='COMMIT_START'),x=>x.cases['transaction-lifecycle'].runs.find(r=>r.id==='commit-1').lockHeld.writeLock='available']){const bad=structuredClone(run);mutate(bad);assert.throws(()=>validateFaultsRun(item.build,bad,options));}
 const falseCommit=structuredClone(r.result);falseCommit.first.error='optimistic version mismatch';assert.throws(()=>checkFaultsResult(falseCommit,'commit'));
});
test('resource release cannot be inferred from worker exit or a replacement provider',()=>{
 const r=record('cancel-1');for(const field of ['sameProvider','sameContext','tasksJoined']){const bad=structuredClone(r.result);bad[field]=false;assert.throws(()=>checkFaultsResult(bad,r.mode));}
 for(const mutate of [x=>x.cases['transaction-lifecycle'].runs.find(r=>r.id==='cancel-1').lockReleased.writeLock='held',x=>x.logs.find(l=>l.label==='java-faults-cancel-1-native').finishedAt=x.logs.find(l=>l.label==='java-faults-cancel-1-failed-database').startedAt]){const bad=structuredClone(run);mutate(bad);assert.throws(()=>validateFaultsRun(item.build,bad,options));}
});
test('failed transactions cannot leak any business field, receipt or unrelated update timestamp',()=>{
 const r=record('commit-1');for(const mutate of [x=>x.inventory[0].available_quantity--,x=>x.orders[0].order_status=1002,x=>x.roots[0].reservation_sequence++,x=>x.items[0].update_time='dirty',x=>x.reservations=structuredClone(r.after.reservations)]){const bad=structuredClone(r.failed);mutate(bad);assert.throws(()=>expectedStockSnapshot(seed,bad,[]));}
 const bad=structuredClone(r.result);bad.recovery.code='REPLAY';assert.throws(()=>checkFaultsResult(bad,'commit'));const control=record('control');control.result.recovery.receiptId++;assert.throws(()=>checkFaultsResult(control.result,'control'));
});
test('missing repetitions, snapshots, probes or source-bound barrier records cannot receive a PASS',()=>{
 for(const mutate of [x=>x.cases['transaction-lifecycle'].runs.pop(),x=>x.checkpoints.pop(),x=>x.logs=x.logs.filter(l=>l.label!=='java-faults-cancel-1-held-probe'),x=>x.cases['transaction-lifecycle'].runs[0].first.pid=0]){const bad=structuredClone(run);mutate(bad);assert.throws(()=>validateFaultsRun(item.build,bad,options));}
});
test('read-only oracle detects dirty stock without changing database bytes; lock probe observes actual transactions',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'order-lifecycle-oracle-'));try{
  const db=path.join(folder,'check.sqlite');fs.copyFileSync(path.join(root,'static/examples/order/p2-faults/discovery/java-published-failure/commit-failure.sqlite'),db);const bytes=fs.readFileSync(db),oracle=()=>spawnSync('python3',[path.join(root,'static/examples/order/p2-faults/check_database.py'),db,'check'],{encoding:'utf8'});const clean=oracle();assert.equal(clean.status,0,clean.stderr);assert.deepEqual(fs.readFileSync(db),bytes);
  const mutated=spawnSync('python3',['-c','import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);c.execute("UPDATE inventory_data SET available_quantity=-1");c.commit();c.close()',db]);assert.equal(mutated.status,0);const dirty=fs.readFileSync(db);assert.notEqual(oracle().status,0);assert.deepEqual(fs.readFileSync(db),dirty);fs.writeFileSync(db,bytes);
  const check=spawnSync('python3',['-c',`import sqlite3,json,subprocess,sys
c=sqlite3.connect(sys.argv[1]);c.execute('BEGIN IMMEDIATE')
probe=lambda:json.loads(subprocess.check_output([sys.executable,sys.argv[2],sys.argv[1],'probe']))
a=probe();assert a['writeLock']=='held' and a['sqliteCode']==5
c.rollback();c.close();assert probe()['writeLock']=='available'`,db,path.join(root,'static/examples/order/p2-faults/install_fault.py')],{encoding:'utf8'});assert.equal(check.status,0,check.stderr);assert.deepEqual(fs.readFileSync(db),bytes);
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('seven language documentation links lifecycle sources and scopes the new Java pending-release marker',()=>{
 const doc=fs.readFileSync(path.join(root,'docs/core/getting-started/order-workflow.md'),'utf8');assert(doc.includes('{#transaction-lifecycle}'));assert(doc.includes('Lifecycle WORKSPACE PASS — RELEASE PENDING'));assert(doc.includes('Sustained stress'));for(const lang of ['java','rust','typescript','python','go','dotnet','swift']){const text=fs.readFileSync(path.join(root,'docs/languages',lang,'scenarios.md'),'utf8');assert(text.includes('/examples/order/p2-faults/native/'+lang+'/'));assert(text.includes('/examples/order/p2-faults/evidence/native-sqlite-2026-10-28.json'));assert(text.includes('Java 1.555-RELEASE fails COMMIT cleanup'));assert(text.includes('/examples/school/advanced/'));}
});
