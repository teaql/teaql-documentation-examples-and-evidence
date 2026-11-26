import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {nativeReceiptPath,validateNativeReceipt,validateNativeRun} from './order-native-contract.mjs';
const root=path.resolve(import.meta.dirname,'..');
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file)));
const receipt=()=>read(nativeReceiptPath);
const options={fixture:read('static/examples/order/fixture.json'),expectations:read('static/examples/order/expectations.json'),
  readLog:file=>fs.readFileSync(path.join(root,receipt().logDirectory,file))};
test('all 56 native reports agree with source-bound SQLite evidence',()=>validateNativeReceipt(receipt(),root));
test('rejects inflated counts, missing languages and lost release qualifications',()=>{
  for(const mutate of [r=>r.totalAssertions=55,r=>delete r.runtimes.swift,r=>r.runtimes.go.verification.qualification='published-runtime',r=>r.schoolQualifications.typescript='published-runtime']) {
    const data=receipt();mutate(data);assert.throws(()=>validateNativeReceipt(data,root));
  }
});
test('rejects source drift and incomplete database or rollback evidence',()=>{
  const stale=receipt();stale.inputs['static/examples/order/native/java/OrderCheck.java']='0'.repeat(64);
  assert.throws(()=>validateNativeReceipt(stale,root),/changed/);
  for(const mutate of [
    r=>delete r.cases['note-not-loaded'],
    r=>r.cases['note-null'].result.fallback='',
    r=>r.checkpoints.pop(),
    r=>r.logs=r.logs.filter(l=>!l.label.includes('-database-')),
    r=>r.logs[0].sha256='0'.repeat(64),
    r=>r.rollbackControl.result.reason='database locked',
    r=>r.rollbackControl.status='NOT RUN',
    r=>r.inputs['static/examples/order/model.xml']='0'.repeat(64),
  ]) {
    const {build,verification}=receipt().runtimes.java;mutate(verification);
    assert.throws(()=>validateNativeRun(build,verification,options));
  }
});
test('read-only database oracle detects null collapse, orphan items and incorrect versions',()=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'order-oracle-'));
  try {
    const database=path.join(directory,'check.sqlite'),snapshot=path.join(directory,'snapshot.json');
    fs.writeFileSync(snapshot,JSON.stringify(receipt().runtimes.java.verification.checkpoints.at(-1).snapshot));
    const setup=spawnSync('python3',['-c',`import sqlite3,json,sys
s=json.load(open(sys.argv[1]));c=sqlite3.connect(sys.argv[2])
for group,table in [('roots','commerce_platform_data'),('statuses','order_status_data'),('orders','customer_order_data'),('items','order_item_data')]:
 fields=list(s[group][0]);c.execute('CREATE TABLE '+table+' ('+','.join('"'+f+'"' for f in fields)+')')
 c.executemany('INSERT INTO '+table+' VALUES ('+','.join('?' for f in fields)+')',[[r[f] for f in fields] for r in s[group]])
c.commit();c.close()`,snapshot,database],{encoding:'utf8'});assert.equal(setup.status,0,setup.stderr);
    const oracle=()=>spawnSync('python3',[path.join(root,'static/examples/order/check_database.py'),database,'edited',path.join(root,'static/examples/order/fixture.json')],{encoding:'utf8'});
    const original=fs.readFileSync(database);const before=createHash('sha256').update(original).digest('hex');
    const good=oracle();assert.equal(good.status,0,good.stderr);
    assert.equal(createHash('sha256').update(fs.readFileSync(database)).digest('hex'),before,'Oracle wrote to SQLite');
    for(const sql of ["UPDATE customer_order_data SET order_note='' WHERE order_note IS NULL",'UPDATE order_item_data SET customer_order=0 WHERE id=1','UPDATE customer_order_data SET version=1 WHERE total_minor=5100']) {
      fs.writeFileSync(database,original);
      const edit=spawnSync('python3',['-c','import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);c.execute(sys.argv[2]);c.commit();c.close()',database,sql],{encoding:'utf8'});
      assert.equal(edit.status,0,edit.stderr);assert.notEqual(oracle().status,0,'Corrupt database was accepted');
    }
  } finally { fs.rmSync(directory,{recursive:true,force:true}); }
});
