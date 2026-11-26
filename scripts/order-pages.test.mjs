import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pagesReceiptPath,validatePagesReceipt,validatePagesRun} from './order-pages-contract.mjs';
import {checkBounded,checkExport,checkPageLog,boundedSteps,exportSteps} from './order-pages.mjs';
const root=path.resolve(import.meta.dirname,'..'),read=file=>JSON.parse(fs.readFileSync(path.join(root,file)));
const receipt=read(pagesReceiptPath),java=receipt.runtimes.java,seed=java.verification.checkpoints.find(c=>c.phase==='pages/seed').snapshot;
const options={fixture:read('static/examples/order/fixture.json'),expectations:read('static/examples/order/expectations.json'),readLog:file=>fs.readFileSync(path.join(root,receipt.logDirectory,file)),readBarrier:file=>fs.readFileSync(path.join(root,receipt.logDirectory,'java',file))};
const bounded=index=>structuredClone(java.verification.cases['order-list'].steps[index].result);
const exported=index=>structuredClone(java.verification.cases['continuous-pages'].steps[index].result);
test('replays 105 cases, 651 SQLite checkpoints, native plans, published failures and prior receipts',()=>validatePagesReceipt(receipt,root));
test('requires seven exact source identities and all retained pending qualifications',()=>{
  for(const mutate of [r=>r.inputs['static/examples/order/p2-pages/native/java/OrderCheck.java']='0'.repeat(64),r=>r.completeP1Baseline.sha256='0'.repeat(64),
    r=>r.runtimes.python.verification.qualification='published-runtime',r=>r.runtimes.typescript.verification.qualification='published-runtime',r=>r.publishedFailures.pop()]) {
    const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>validatePagesReceipt(bad,root));
  }
});
test('bounded search keeps filtered count, ID tie-breaks, per-parent preview and stored totals',()=>{
  checkBounded(bounded(0),seed,boundedSteps[0]);
  for(const mutate of [r=>r.total=9,r=>r.rows.reverse(),r=>r.rows.push(r.rows[0]),r=>r.rows[0].items.push(r.rows[0].items[0]),
    r=>r.rows[0].items=r.rows[1].items,r=>r.rows[0].totalMinor=r.rows[0].items[0].lineTotalMinor,r=>r.rows[0].buyer='BUYER-CONTROL']) {
    const bad=bounded(0);mutate(bad);assert.throws(()=>checkBounded(bad,seed,boundedSteps[0]));
  }
});
test('empty tails keep total eight while an empty filter has total zero; invalid bounds reject',()=>{
  for(let index=3;index<boundedSteps.length;index++)checkBounded(bounded(index),seed,boundedSteps[index]);
  const bad=bounded(3);bad.total=0;assert.throws(()=>checkBounded(bad,seed,boundedSteps[3]));
  assert.throws(()=>checkBounded({rejected:true,reason:'provider timeout'},seed,boundedSteps[7]));
});
test('export requires native seek, exact unbounded total and complete identity coverage',()=>{
  for(const mutate of [r=>r.pages[1].plan='OFFSET_FALLBACK:CACHE_MISS',r=>r.pages[1].total=5,
    r=>r.pages[1].rows[0]=r.pages[0].rows[0],r=>r.pages[2].rows.pop(),r=>r.pages.reverse(),r=>r.seekCount=0]) {
    const bad=exported(0);mutate(bad);assert.throws(()=>checkExport(bad,seed,exportSteps[0]));
  }
});
test('does not accept first-page misreporting, disabled composite optimization or predicate reuse',()=>{
  const miss=exported(2);miss.pages[0].plan='OFFSET_FALLBACK:FIRST_PAGE';assert.throws(()=>checkExport(miss,seed,exportSteps[2]));
  for(const plan of ['CURSOR_SEEK','OFFSET_FALLBACK:DISABLED','OFFSET_FALLBACK:FIRST_PAGE']) {
    const bad=exported(3);bad.pages[1].plan=plan;assert.throws(()=>checkExport(bad,seed,exportSteps[3]));
  }
  const scope=exported(4);scope.pages[1].total=8;assert.throws(()=>checkExport(scope,seed,exportSteps[4]));
  const restart=exported(5);restart.pages[0].plan='CURSOR_SEEK';assert.throws(()=>checkExport(restart,seed,exportSteps[5]));
});
test('native SQL must contain a real ID seek and queries must remain read-only',()=>{
  const record=java.verification.logs.find(l=>l.label==='java-pages-export-ascending-native'),log=options.readLog(record.log).toString();
  checkPageLog(log,'export',exportSteps[0],exported(0));
  assert.throws(()=>checkPageLog(log.replace(/\bid["`]?\s*>/gi,'version >'),'export',exportSteps[0],exported(0)));
  assert.throws(()=>checkPageLog(log+'\nUPDATE customer_order_data SET total_minor=0','export',exportSteps[0],exported(0)));
});
test('replay rejects missing steps, changed read timestamps and metadata standing in for COUNT SQL',()=>{
  for(const mutate of [r=>r.cases['order-list'].steps.pop(),r=>r.cases['continuous-pages'].steps.pop(),r=>r.checkpoints.pop(),r=>r.cases['order-list'].steps[0].after.orders[0].update_time='changed']){
    const bad=structuredClone(java.verification);mutate(bad);assert.throws(()=>validatePagesRun(java.build,bad,options));
  }
  const bad=structuredClone(java.verification),entry=bad.logs.find(l=>l.label==='java-pages-export-ascending-native');
  const modified=options.readLog(entry.log).toString().replace(/SELECT\s+COUNT\([^\n]+/gi,'SELECT 8 FROM customer_order_data');
  entry.sha256=createHash('sha256').update(modified).digest('hex');
  assert.throws(()=>validatePagesRun(java.build,bad,{...options,readLog:file=>file===entry.log?Buffer.from(modified):options.readLog(file)}),/COUNT statements/);
});
test('independent SQLite oracle detects false totals, cross-parent previews and repeated export rows without writing',()=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'order-pages-oracle-'));
  try {
    const database=path.join(directory,'check.sqlite'),snapshot=path.join(directory,'snapshot.json'),spec=path.join(directory,'spec.json'),report=path.join(directory,'report.json');
    fs.writeFileSync(snapshot,JSON.stringify(seed));
    const setup=spawnSync('python3',['-c',`import sqlite3,json,sys
s=json.load(open(sys.argv[1]));c=sqlite3.connect(sys.argv[2])
for group,table in [('roots','commerce_platform_data'),('statuses','order_status_data'),('orders','customer_order_data'),('items','order_item_data')]:
 fields=list(s[group][0]);c.execute('CREATE TABLE '+table+' ('+','.join('"'+f+'"' for f in fields)+')')
 c.executemany('INSERT INTO '+table+' VALUES ('+','.join('?' for f in fields)+')',[[r[f] for f in fields] for r in s[group]])
c.commit();c.close()`,snapshot,database],{encoding:'utf8'});assert.equal(setup.status,0,setup.stderr);
    const original=fs.readFileSync(database),oracle=()=>spawnSync('python3',[path.join(root,'static/examples/order/p2-pages/check_page.py'),database,spec,report],{encoding:'utf8'});
    for(const [kind,step,value,mutations] of [
      ['bounded',boundedSteps[0],bounded(0),[r=>r.total=9,r=>r.rows[0].items=r.rows[1].items]],
      ['export',exportSteps[0],exported(0),[r=>r.pages[1].rows[0]=r.pages[0].rows[0],r=>r.pages[1].total=5]],
    ]) {
      fs.writeFileSync(spec,JSON.stringify({kind,...step}));fs.writeFileSync(report,JSON.stringify(value));const good=oracle();assert.equal(good.status,0,good.stderr);
      for(const mutate of mutations){const bad=structuredClone(value);mutate(bad);fs.writeFileSync(report,JSON.stringify(bad));assert.notEqual(oracle().status,0);}
    }
    assert.deepEqual(fs.readFileSync(database),original,'Page oracle changed SQLite');
  } finally {fs.rmSync(directory,{recursive:true,force:true});}
});
