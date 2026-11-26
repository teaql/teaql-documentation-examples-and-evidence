import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {nativeRuntimeIds,nativeReceiptPath} from './order-native-contract.mjs';
import {p1ReceiptPath} from './order-p1-contract.mjs';
import {completionReceiptPath,validateCompletionRun,validateCompletionReceipt} from './order-completion-contract.mjs';
import {parseOrderReport} from './order-evidence.mjs';
import {pageCases,boundedSteps,exportSteps,checkBounded,checkExport,checkPageLog} from './order-pages.mjs';
export const pagesReceiptPath='static/examples/order/p2-pages/evidence/native-sqlite-2026-10-27.json';
const hash=data=>createHash('sha256').update(data).digest('hex');
export function validatePagesRun(build,run,options) {
  assert.equal(build.suite,'order-pages');assert.equal(run.suite,'order-pages');assert.equal(run.status,'PASS');
  assert.equal(run.passed,15);assert.equal(run.total,15);assert.equal(Object.keys(run.cases).length,15);
  validateCompletionRun({...build,suite:'order-complete'},{...run,suite:'order-complete',passed:13,total:13,
    cases:Object.fromEntries(Object.entries(run.cases).filter(([id])=>!pageCases.includes(id))),
    checkpoints:run.checkpoints.filter(c=>!c.phase.startsWith('pages/')),logs:run.logs.filter(r=>!r.label.includes('-pages-'))},options);
  const language=run.logs.find(r=>r.label.endsWith('-bootstrap')).label.split('-')[0];
  const texts=new Map();for(const record of run.logs) {assert.equal(record.exitCode,0);const data=options.readLog(record.log);assert.equal(hash(data),record.sha256);texts.set(record.log,data.toString());}
  const exact=name=>{const logs=run.logs.filter(r=>r.label===`${language}-pages-${name}`);assert.equal(logs.length,1,`Missing/duplicate ${name}`);return texts.get(logs[0].log);};
  const snapshots=run.checkpoints.filter(c=>c.phase.startsWith('pages/'));assert.equal(snapshots.length,18);assert.equal(run.checkpoints.length,93);
  assert.deepEqual(snapshots.map(c=>c.phase),['pages/bootstrap','pages/seed',...boundedSteps.map(s=>'pages/bounded-'+s.id),...exportSteps.map(s=>'pages/export-'+s.id)]);
  for(const checkpoint of snapshots)assert.deepEqual(JSON.parse(exact(checkpoint.phase.slice(6)+'-database')),checkpoint.snapshot);
  assert.equal(snapshots[0].phase,'pages/bootstrap');assert.equal(snapshots[0].snapshot.orders.length,0);assert.equal(snapshots[0].snapshot.items.length,0);
  assert.equal(snapshots[1].phase,'pages/seed');const seed=snapshots[1].snapshot;
  assert.equal(seed.orders.length,9);assert.equal(seed.items.length,27);assert.equal(seed.orders.filter(o=>o.buyer_reference==='BUYER-EXPORT').length,8);
  assert(exact('bootstrap-native').includes('ORDER_OK phase=bootstrap'));const seedLog=exact('seed-native');assert(seedLog.includes('ORDER_OK phase=seed')&&seedLog.includes('auditReason')&&seedLog.includes('Seed the Order workflow fixture'));
  let n=2;
  for(const [kind,id,steps,check] of [['bounded','order-list',boundedSteps,checkBounded],['export','continuous-pages',exportSteps,checkExport]]) {
    const entry=run.cases[id];assert.equal(entry.status,'PASS');assert.equal(entry.steps.length,steps.length);
    for(const [index,step] of steps.entries()) {
      const value=entry.steps[index];for(const [key,expected] of Object.entries(step))assert.deepEqual(value[key],expected);
      assert.equal(value.status,'PASS');const name=kind+'-'+step.id,phase='pages-'+kind,log=exact(name+'-native');
      assert(log.includes('ORDER_OK phase='+phase));assert.deepEqual(parseOrderReport(log,phase),value.result);check(value.result,seed,step);checkPageLog(log,kind,step,value.result);
      if(!step.invalid) {
        const statements=log.slice(log.indexOf('ORDER_PAGES_BEGIN')).replaceAll('\\"','"').match(/SELECT\s+COUNT\([^\n]+/gi)||[];
        assert.equal(statements.length,kind==='export'?step.offsets.length:1,'Require actual provider COUNT statements, not trace metadata');
        for(const sql of statements) {
          assert(/customer_order_data/i.test(sql)&&/buyer_reference/i.test(sql));
          assert(!/\bid["`]?\s*[<>]\s*/i.test(sql),'Total must exclude the cursor boundary');
        }
      }
      assert.equal(exact(name+'-oracle').trim(),'ORDER_PAGE_ORACLE_OK');assert.deepEqual(value.after,seed);assert.deepEqual(snapshots[n++].snapshot,seed);
      const command=run.logs.find(r=>r.label===`${language}-pages-${name}-oracle`),folder=path.basename(path.dirname(command.args[2]));
      assert.deepEqual(JSON.parse(options.readBarrier(path.join(folder,path.basename(command.args[2])))),{kind,...step});
      assert.deepEqual(JSON.parse(options.readBarrier(path.join(folder,path.basename(command.args[3])))),value.result);
    }
  }
  assert.equal(n,18);assert.equal(run.logs.filter(r=>r.label.endsWith('-database')||r.label.includes('-database-')).length,93);
}
export function validatePagesReceipt(receipt,root) {
  assert.equal(receipt.stage,'order-p2-pages-native-sqlite-verified');assert.equal(receipt.passedAssertions,105);assert.equal(receipt.totalAssertions,105);
  assert.equal(receipt.newP2Assertions,14);assert.equal(receipt.passedDatabases,7);assert.equal(receipt.databaseCheckpoints,651);
  assert.deepEqual(Object.keys(receipt.runtimes),nativeRuntimeIds);
  for(const [file,digest] of Object.entries({...receipt.inputs,...receipt.evidence})) {const p=path.resolve(root,file);assert(p.startsWith(path.resolve(root)+path.sep));assert.equal(hash(fs.readFileSync(p)),digest,`Order P2 evidence changed: ${file}`);}
  assert.equal(receipt.completeP1Baseline.path,completionReceiptPath);assert.equal(receipt.concurrencyBaseline.path,p1ReceiptPath);assert.equal(receipt.firstFlowBaseline.path,nativeReceiptPath);
  for(const baseline of [receipt.completeP1Baseline,receipt.concurrencyBaseline,receipt.firstFlowBaseline,receipt.schoolBaseline])assert.equal(hash(fs.readFileSync(path.join(root,baseline.path))),baseline.sha256,'Historical receipt changed');
  validateCompletionReceipt(JSON.parse(fs.readFileSync(path.join(root,completionReceiptPath))),root);
  const discovery=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/p2-pages/discovery/manifest.json')));
  assert.equal(discovery.modelSha256,receipt.inputs['static/examples/order/model.xml']);assert.equal(discovery.evaluationSha256,receipt.inputs['static/examples/order/p2-pages/discovery/evaluation.log']);
  const generator=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/p2-pages/discovery/generator.json')));
  assert.equal(generator.status,'workspace-tested-pending-deployment');assert.equal(generator.modelSha256,discovery.modelSha256);
  assert.equal(generator.testLogSha256,receipt.inputs['static/examples/order/p2-pages/discovery/workspace-assist-test.log']);
  assert.deepEqual(generator.tests.OrderPaginationAssistTest,{tests:1,failures:0,errors:0,skipped:0});
  for(const entry of Object.values(generator.sources))assert.equal(entry.sha256,receipt.inputs['static/examples/order/p2-pages/discovery/'+entry.copy]);
  assert.deepEqual(discovery.runtimes.map(r=>r.language),nativeRuntimeIds.map(l=>l==='go'?'golang':l));
  for(const item of discovery.runtimes) {
    assert.equal(item.calls.length,12);assert.equal(new Set(item.calls.map(c=>c.command[1])).size,12);
    for(const call of item.calls){assert.equal(call.exitCode,0);assert.equal(call.sha256,receipt.inputs['static/examples/order/p2-pages/'+call.file]);}
    assert.equal(item.guideSha256,receipt.inputs[`static/examples/order/p2-pages/discovery/${item.language}/AGENTS.md`]);
    const supplement=fs.readFileSync(path.join(root,`static/examples/order/p2-pages/discovery/${item.language}/workspace-list-page-customer_order.md`),'utf8');
    assert(supplement.includes('Optional pagination plans')&&supplement.includes('CURSOR_SEEK'));
  }
  const school=JSON.parse(fs.readFileSync(path.join(root,receipt.schoolBaseline.path)));
  const fixture=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/fixture.json'))),expectations=JSON.parse(fs.readFileSync(path.join(root,'static/examples/order/expectations.json')));
  for(const language of nativeRuntimeIds) {
    const item=receipt.runtimes[language],key=language==='go'?'golang':language;
    assert.equal(item.verification.qualification,['java','swift'].includes(language)?'published-runtime':'workspace-pending-release');
    validatePagesRun(item.build,item.verification,{fixture,expectations,readLog:file=>fs.readFileSync(path.join(root,receipt.logDirectory,file)),readBarrier:file=>fs.readFileSync(path.join(root,receipt.logDirectory,key,file))});
    for(const [file,digest] of Object.entries(item.build.inputs))assert.equal(digest,receipt.inputs[file]);
    for(const [file,digest] of Object.entries(item.build.applicationSources))assert.equal(digest,receipt.inputs[`static/examples/order/p2-pages/native/${language}/${file}`]);
    assert.equal(item.schoolQualification,school.runtimes[language].verification.qualification);assert.equal(item.generation.modelSha256,receipt.inputs['static/examples/order/model.xml']);
  }
  assert.deepEqual(receipt.publishedFailures.map(f=>f.runtime),['rust','python','dotnet']);
  for(const failure of receipt.publishedFailures) {
    assert(receipt.evidence[failure.path]);const data=fs.readFileSync(path.join(root,failure.path),'utf8');
    if(failure.runtime==='dotnet') {assert(data.includes('error CS1061')&&data.includes('ContinuousPagePlan'));continue;}
    const run=JSON.parse(data);assert.equal(run.runtimeSource.kind,'release');assert.equal(run.status,'FAIL');assert.equal(run.cases['continuous-pages'].status,'FAIL');
    if(failure.runtime==='rust')assert.equal(run.cases['continuous-pages'].steps.find(s=>s.id==='missing-cursor').result.pages[0].plan,'OFFSET_FALLBACK:FIRST_PAGE');
    else {
      const log=run.logs.find(l=>l.label==='python-pages-export-ascending-native');assert.notEqual(log.exitCode,0);
      const text=fs.readFileSync(path.join(root,receipt.logDirectory,log.log));assert.equal(hash(text),log.sha256);assert(text.toString().includes("has no attribute 'continuous_page_plan'"));
    }
  }
}
