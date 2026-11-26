import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {insightsReceiptPath,validateInsightsReceipt,validateInsightsRun} from './order-insights-contract.mjs';
import {retainedSteps,summarySteps,checkRetained,checkSummary,checkInsightLog} from './order-insights.mjs';
const root=path.resolve(import.meta.dirname,'..'),read=file=>JSON.parse(fs.readFileSync(path.join(root,file)));
const receipt=read(insightsReceiptPath),java=receipt.runtimes.java,seed=java.verification.checkpoints.find(c=>c.phase==='insights/seed').snapshot;
const options={fixture:read('static/examples/order/fixture.json'),expectations:read('static/examples/order/expectations.json'),readLog:file=>fs.readFileSync(path.join(root,receipt.logDirectory,file)),readBarrier:file=>fs.readFileSync(path.join(root,receipt.logDirectory,'java',file))};
const retained=i=>structuredClone(java.verification.cases['retained-id-pages'].steps[i].result),summary=i=>structuredClone(java.verification.cases['order-analytics'].steps[i].result);
test('replays 119 native cases, 742 SQLite checks, local discovery, runtime repair and immutable historical evidence',()=>validateInsightsReceipt(receipt,root));
test('cannot upgrade workspace qualifications or substitute fresh online evidence',()=>{
 for(const mutate of [r=>r.freshOnlineEvaluation=true,r=>r.discoveryMode='online',r=>r.paginationBaseline.sha256='0'.repeat(64),r=>r.runtimes.dotnet.verification.qualification='published-runtime',r=>r.runtimes.go.verification.qualification='published-runtime',r=>r.runtimes.typescript.verification.qualification='published-runtime']){const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>validateInsightsReceipt(bad,root));}
});
test('random jumps require complete ordered retained IDs, stable pages and genuine hits',()=>{
 for(const mutate of [r=>r.events.find(e=>e.op==='put').ids.reverse(),r=>r.events.find(e=>e.op==='put').ids.pop(),r=>r.pages[0].rows.reverse(),r=>r.pages[1].total=3,r=>r.events=r.events.map(e=>({...e,hit:false})),r=>r.pages[1].plan='ID_SET_BUILD']){const bad=retained(0);mutate(bad);assert.throws(()=>checkRetained(bad,seed,retainedSteps[0]));}
});
test('empty sets remain retained and overflow lower bounds are never exact totals',()=>{
 const empty=retained(1);empty.events=empty.events.filter(e=>e.op!=='put');assert.throws(()=>checkRetained(empty,seed,retainedSteps[1]));
 for(const mutate of [r=>r.pages[0].total=5,r=>r.pages[0].observedCount=8,r=>r.events.push({op:'put',key:r.events[0].key,ids:[1,2,3,4]})]){const bad=retained(2);mutate(bad);assert.throws(()=>checkRetained(bad,seed,retainedSteps[2]));}
});
test('predicate changes use distinct keys and return the correct buyer set',()=>{
 for(const mutate of [r=>r.events.forEach(e=>{if(e.key)e.key='shared-key';}),r=>r.pages[1].total=8,r=>r.pages[1].rows=r.pages[0].rows]){const bad=retained(3);mutate(bad);assert.throws(()=>checkRetained(bad,seed,retainedSteps[3]));}
});
test('expiry requires elapsed time and invalidation targets the actual retained key',()=>{
 const expiry=retained(4);expiry.events.find(e=>e.op==='wait').elapsedMs=0;assert.throws(()=>checkRetained(expiry,seed,retainedSteps[4]));
 for(const mutate of [r=>r.events.find(e=>e.op==='invalidate').key='unrelated',r=>r.events=r.events.filter(e=>e.op!=='invalidate'),r=>r.events.unshift(r.events.splice(r.events.findIndex(e=>e.op==='invalidate'),1)[0])]){const bad=retained(5);mutate(bad);assert.throws(()=>checkRetained(bad,seed,retainedSteps[5]));}
});
test('summary keeps provider sums, same-currency counts, all/matched facets and per-parent previews aligned',()=>{
 for(const mutate of [r=>r.summary[0].totalMinor=39300,r=>r.summary[0].count=9,r=>r.groups[0].count++,r=>r.allBuckets.DRAFT++,r=>r.rows[0].items=r.rows[1].items,r=>r.rows[0].items.push(r.rows[0].items[0]),r=>r.total=3,r=>r.currency='EUR']){const bad=summary(0);mutate(bad);assert.throws(()=>checkSummary(bad,seed,summarySteps[0]));}
 const large=summary(1);large.matchedBuckets.DRAFT=0;assert.throws(()=>checkSummary(large,seed,summarySteps[1]));
});
test('empty provider SUM stays null and all status buckets remain present',()=>{
 for(const mutate of [r=>r.summary[0].totalMinor=0,r=>delete r.allBuckets.CANCELLED,r=>r.matchedBuckets.DRAFT=0]){const bad=summary(4);mutate(bad);assert.throws(()=>checkSummary(bad,seed,summarySteps[4]));}
});
test('SQL must show retained identity fetches, exact overflow counts and actual grouped sums without writes',()=>{
 const log=name=>options.readLog(java.verification.logs.find(l=>l.label===`java-insights-${name}-native`).log).toString();
 const jumps=log('retained-jumps'),overflow=log('retained-overflow'),sums=log('summary-all-usd');
 assert.throws(()=>checkInsightLog(jumps.replace(/\bid["`]?\s+IN\s*\(/gi,'version IN ('),'retained',retainedSteps[0],retained(0)));
 assert.throws(()=>checkInsightLog(overflow.replace(/SELECT\s+COUNT\(/gi,'SELECT MAX('),'retained',retainedSteps[2],retained(2)));
 assert.throws(()=>checkInsightLog(sums.replace(/SUM\(/gi,'MAX('),'summary',summarySteps[0],summary(0)));
 assert.throws(()=>checkInsightLog(sums+'\nUPDATE customer_order_data SET total_minor=0','summary',summarySteps[0],summary(0)));
});
test('replay rejects missing sequences and any changed persisted field or timestamp',()=>{
 for(const mutate of [r=>r.cases['retained-id-pages'].steps.pop(),r=>r.cases['order-analytics'].steps.pop(),r=>r.checkpoints.pop(),r=>r.cases['order-analytics'].steps[0].after.orders[0].update_time='changed']){const bad=structuredClone(java.verification);mutate(bad);assert.throws(()=>validateInsightsRun(java.build,bad,options));}
});
test('independent SQLite oracle detects incorrect pages and aggregates without modifying database bytes',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'order-insights-oracle-'));
 try{
  const database=path.join(directory,'check.sqlite'),snapshot=path.join(directory,'snapshot.json'),spec=path.join(directory,'spec.json'),report=path.join(directory,'report.json');fs.writeFileSync(snapshot,JSON.stringify(seed));
  const setup=spawnSync('python3',['-c',`import sqlite3,json,sys
s=json.load(open(sys.argv[1]));c=sqlite3.connect(sys.argv[2])
for group,table in [('roots','commerce_platform_data'),('statuses','order_status_data'),('orders','customer_order_data'),('items','order_item_data')]:
 fields=list(s[group][0]);c.execute('CREATE TABLE '+table+' ('+','.join('"'+f+'"' for f in fields)+')')
 c.executemany('INSERT INTO '+table+' VALUES ('+','.join('?' for f in fields)+')',[[r[f] for f in fields] for r in s[group]])
c.commit();c.close()`,snapshot,database],{encoding:'utf8'});assert.equal(setup.status,0,setup.stderr);
  const original=fs.readFileSync(database),oracle=()=>spawnSync('python3',[path.join(root,'static/examples/order/p2-insights/check_insights.py'),database,spec,report],{encoding:'utf8'});
  for(const [kind,step,value,mutations] of [
   ['retained',retainedSteps[0],retained(0),[r=>r.pages[0].rows.reverse(),r=>r.pages[1].total=5]],
   ['summary',summarySteps[0],summary(0),[r=>r.summary[0].totalMinor=39300,r=>r.rows[0].items=r.rows[1].items,r=>r.allBuckets.DRAFT=4]],
   ['summary',summarySteps[4],summary(4),[r=>r.summary[0].totalMinor=0]],
  ]){fs.writeFileSync(spec,JSON.stringify({kind,...step}));fs.writeFileSync(report,JSON.stringify(value));const good=oracle();assert.equal(good.status,0,good.stderr);for(const mutate of mutations){const bad=structuredClone(value);mutate(bad);fs.writeFileSync(report,JSON.stringify(bad));assert.notEqual(oracle().status,0);}}
  assert.deepEqual(fs.readFileSync(database),original);
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});
