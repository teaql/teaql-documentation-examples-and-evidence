import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {nativeReceiptPath,validateNativeReceipt} from './order-native-contract.mjs';
import {p1ReceiptPath,validateP1Receipt} from './order-p1-contract.mjs';
import {completionReceiptPath,validateCompletionReceipt} from './order-completion-contract.mjs';
import {pagesReceiptPath,validatePagesReceipt} from './order-pages-contract.mjs';
import {insightsReceiptPath,validateInsightsReceipt} from './order-insights-contract.mjs';
import {isolationReceiptPath,validateIsolationReceipt} from './order-isolation-contract.mjs';
import {stockReceiptPath,validateStockReceipt} from './order-stock-contract.mjs';
import {faultsReceiptPath,validateFaultsReceipt} from './order-faults-contract.mjs';
import {stressReceiptPath,validateStressReceipt} from './order-stress-contract.mjs';

export const runtimeIds = ['java', 'rust', 'typescript', 'python', 'go', 'dotnet', 'swift'];
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const base = path.join(root, 'static/examples/order');
export const readJSON = file => JSON.parse(fs.readFileSync(file, 'utf8'));
export const sha256 = value => createHash('sha256').update(value).digest('hex');

// This checks the acceptance specification, not a substitute runtime or database.
export function validateFixture(fixture, expected) {
  assert.equal(expected.kind, 'acceptance-specification-not-execution');
  assert.equal(fixture.provider, 'SQLite');
  assert.equal(fixture.currency, 'USD');
  assert.equal(fixture.orders.length, expected.initialCounts.orders);
  const keys = new Set();
  let itemCount = 0;
  for (const order of fixture.orders) {
    assert(!keys.has(order.order_number), 'Duplicate order business key');
    keys.add(order.order_number);
    assert.equal(order.currency_code, 'USD');
    assert.equal(order.order_status, 'DRAFT');
    assert(Object.hasOwn(order, 'order_note'), 'Missing note is not loaded SQL NULL');
    assert(order.order_note === null || typeof order.order_note === 'string');
    assert(order.items.length > 0 && order.items.length <= fixture.limits.maxItems);
    const skus = new Set();
    let total = 0;
    for (const item of order.items) {
      assert(!skus.has(item.sku_code), 'Duplicate SKU within an order');
      skus.add(item.sku_code);
      assert(Number.isSafeInteger(item.quantity) && item.quantity > 0 && item.quantity <= fixture.limits.maxQuantity, 'Invalid quantity');
      assert(Number.isSafeInteger(item.unit_price_minor) && item.unit_price_minor >= 0 && item.unit_price_minor <= fixture.limits.maxUnitPriceMinor, 'Invalid minor-unit price');
      assert.equal(item.line_total_minor, item.quantity * item.unit_price_minor, 'Incorrect line total');
      total += item.line_total_minor;
    }
    assert(Number.isSafeInteger(total) && total <= fixture.limits.maxTotalMinor);
    assert.equal(order.total_minor, total, 'Incorrect order total');
    itemCount += order.items.length;
  }
  assert.equal(itemCount, expected.initialCounts.items);
  assert.equal(expected.noteReads.length, 4);
  const observedStates = [];
  for (const probe of expected.noteReads) {
    const order = fixture.orders.find(o => o.order_number === probe.order);
    assert(order, 'Unknown note probe order');
    if (!probe.selected) {
      assert.equal(probe.state, 'NotLoaded');
      assert.equal(probe.evalOutcome, 'missing-field-error');
      assert.equal(probe.withNullDefaultOutcome, 'missing-field-error');
      observedStates.push('NotLoaded');
    } else {
      assert.equal(probe.state, order.order_note === null ? 'Null' : 'Value');
      assert.equal(probe.value, order.order_note);
      assert.equal(probe.withNullDefault, order.order_note === null ? 'No note' : order.order_note);
      observedStates.push(order.order_note === null ? 'Null' : order.order_note === '' ? 'Empty' : 'Value');
    }
  }
  assert.deepEqual(observedStates.sort(), ['Empty', 'NotLoaded', 'Null', 'Value']);
  const edit = expected.edit;
  const order = fixture.orders.find(o => o.order_number === edit.order);
  assert(order, 'Unknown edit order');
  const item = order.items.find(i => i.sku_code === edit.sku);
  assert(item, 'Unknown edit item');
  assert.equal(edit.expectedLineTotalMinor, edit.newQuantity * item.unit_price_minor);
  assert.equal(edit.expectedOrderTotalMinor, order.total_minor - item.line_total_minor + edit.expectedLineTotalMinor);
  assert.deepEqual(edit.unchangedSkus, order.items.filter(i => i !== item).map(i => i.sku_code));
  assert.deepEqual(edit.unchangedOrders, fixture.orders.filter(o => o !== order).map(o => o.order_number));
  assert.deepEqual(expected.invalidQuantities, [0, -1, 1.5, fixture.limits.maxQuantity + 1]);
}

export function validateCatalog(catalog,native) {
  const verified=catalog.stage==='native-sqlite-verified';
  assert(['model-and-assist-reviewed','native-sqlite-verified'].includes(catalog.stage));
  if(verified)assert(native?.stage==='native-sqlite-verified','Order needs its own native receipt');
  assert.equal(catalog.firstFlow.status,verified?'verified':'planned');
  assert.deepEqual(catalog.runtimes.map(r => r.id), runtimeIds);
  const ids = catalog.cases.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length, 'Duplicate scenario ID');
  assert.deepEqual(catalog.firstFlow.cases, catalog.cases.filter(c => c.priority === 'P0').map(c => c.id));
  assert.equal(catalog.firstFlow.cases.length, 8);
  for (const c of catalog.cases) {
    assert.equal(c.status,verified&&c.priority==='P0'?'verified':verified&&c.id==='child-conflict-rollback'?'covered-by-first-flow-gate':'planned');
    assert(['P0', 'P1', 'P2'].includes(c.priority));
    assert(c.acceptance.trim());
    assert(['v1', 'extension-required'].includes(c.modelRequirement));
  }
  for (const r of catalog.runtimes) {
    assert.equal(r.nativeStatus,verified?'verified':'not-run','Order needs its own native receipt');
    if(verified)assert.equal(native.runtimes[r.id]?.verification.status,'PASS');
    assert.equal(r.integration.status, 'planned');
    assert.equal(r.cliKey, r.id === 'go' ? 'golang' : r.id);
  }
}

export function validateEvidence(receipt, directory = path.join(base,'evidence/model-baseline-2026-10-27')) {
  assert.equal(receipt.stage, 'model-and-assist-reviewed');
  assert.equal(receipt.nativeExecution.status, 'not-run');
  assert.equal(receipt.nativeExecution.passedRuntimes, 0);
  assert.equal(receipt.nativeExecution.totalRuntimes, 7);
  for (const [relative, hash] of Object.entries(receipt.files)) {
    const file = path.resolve(directory, relative);
    assert(file.startsWith(path.resolve(directory) + path.sep), 'Evidence path escapes fixture');
    assert.equal(sha256(fs.readFileSync(file)), hash, `Evidence changed: ${relative}`);
  }
  for (const file of ['model.xml', 'fixture.json', 'expectations.json', 'scenario-catalog.json', receipt.evaluation.report]) {
    assert(receipt.files[file], `Missing evidence fingerprint: ${file}`);
  }
  const report = fs.readFileSync(path.join(directory, receipt.evaluation.report), 'utf8');
  for (const [name, count] of [['Errors', 0], ['Warnings', 1], ['Suggestions', 2]]) {
    assert(report.includes(`**${name}**: ${count}`), `Unexpected evaluation ${name}`);
    assert.equal(receipt.evaluation[name.toLowerCase()], count);
  }
  assert.deepEqual(receipt.assist.map(r => r.runtime), runtimeIds);
  for (const runtime of receipt.assist) {
    assert.equal(runtime.calls.length, 3);
    const key = runtime.runtime === 'go' ? 'golang' : runtime.runtime;
    assert.deepEqual(runtime.calls.map(call => call.target),
      ['query/customer_order', 'query/customer_order.order_note', 'expression/customer_order'].map(scope => `${key}-assist-${scope}`));
    for (const call of runtime.calls) {
      assert.equal(call.exitCode, 0);
      assert(receipt.files[call.output], `Missing Assist fingerprint: ${call.output}`);
      const text = fs.readFileSync(path.join(directory, call.output), 'utf8');
      assert(text.includes(call.target), 'Assist target does not match captured output');
      assert(!/Bad Request|Error: Command failed/.test(text), 'Failed Assist cannot be counted');
    }
  }
}

export function renderTables(catalog, school, native, p1, p1Catalog, complete, completeCatalog, pages, pagesCatalog, insights, insightsCatalog, isolation, isolationCatalog, stock, stockCatalog, faults, faultsCatalog, stress) {
  const current=insights||pages||complete||p1||native;
  // The revised-model receipt names its case tenant-isolation; the immutable
  // original roadmap names that same business scenario trusted-policy.
  const isolationOverlay=(isolationCatalog?.cases||[]).map(c=>c.id==='tenant-isolation'?{...c,id:'trusted-policy'}:c);
  const overlay=new Map([...(p1Catalog?.cases||[]),...(completeCatalog?.cases||[]),...(pagesCatalog?.cases||[]),...(insightsCatalog?.cases||[]),...(faultsCatalog?.cases||[]),...isolationOverlay,...(stockCatalog?.cases||[]).map(c=>({...c,modelRequirement:'stock-v1.2.0',acceptance:'Reserve one complete single-SKU Order with a tenant version CAS; atomically confirm the Order, move available stock to reserved and insert a scoped receipt. Verify late-insert rollback, fresh-process replay, payload mismatch rejection and synchronized oversell/duplicate races.'}))].map(c=>[c.id,c]));
  if(stress){const lifecycle=overlay.get('transaction-lifecycle');assert(lifecycle);overlay.set('transaction-lifecycle',{...lifecycle,acceptance:lifecycle.acceptance+' Separate sustained-load receipt: four retained workers, 120 seconds, atomic Order/item edits, rollback, bounded resource plateau, drain, cooldown, recovery and native provider shutdown.'});}
  for(const id of overlay.keys())assert(catalog.cases.some(c=>c.id===id),`Unmatched verified Order scenario: ${id}`);
  const scenarios = ['| Priority | Shared business scenario | Acceptance boundary | Model | Status |', '| --- | --- | --- | --- | --- |',
    ...catalog.cases.map(original => { const c=overlay.has(original.id)?{...original,...overlay.get(original.id),status:'verified'}:original; return `| ${c.priority} | ${c.title} | ${c.acceptance} | ${c.modelRequirement === 'v1' ? 'v1' : c.modelRequirement==='isolation-v1.1.0'?'Isolation v1.1.0':c.modelRequirement==='stock-v1.2.0'?'Stock v1.2.0':'Extension required'} | ${c.status==='verified'?'7/7 PASS':c.status==='covered-by-first-flow-gate'?'Draft-edit gate; no extra case count':'Planned'} |`; })].join('\n');
  const runtimes = ['| Runtime | Ecosystem example to develop | Advertised candidate target | Additional acceptance focus |', '| --- | --- | --- | --- |',
    ...catalog.runtimes.map(r => `| ${r.label} | ${r.integration.title} | \`${r.integration.candidateTarget}\` | ${r.integration.focus} |`)].join('\n');
  const status = ['| Runtime | Order native / SQLite | Order runtime qualification | Retained School advanced qualification |', '| --- | --- | --- | --- |',
    ...catalog.runtimes.map(r => `| ${r.label} | ${current.runtimes[r.id].verification.passed}/${current.runtimes[r.id].verification.total} core PASS${isolation?' · 1/1 isolation PASS':''}${stock?' · 1/1 stock PASS':''}${faults?' · 1/1 lifecycle PASS':''}${stress?' · 1/1 soak PASS':''} | ${current.runtimes[r.id].verification.qualification==='workspace-pending-release'?'**WORKSPACE PASS — RELEASE PENDING**':'Published runtime PASS'}${faults&&r.id==='java'?' (core/isolation/stock) · **Lifecycle WORKSPACE PASS — RELEASE PENDING**':''}${stress&&r.id==='java'?' · Soak uses same workspace':''}${r.id==='typescript'?' · nullable generator fix pending deployment':''} | ${school.runtimes[r.id].verification.qualification === 'workspace-pending-release' ? '**WORKSPACE PASS — RELEASE PENDING**' : 'Published runtime PASS'} |`)].join('\n');
  return {scenarios, runtimes, status};
}

export function replaceBlock(text, name, body) {
  const start = `<!-- order-contract:${name}:start -->`;
  const end = `<!-- order-contract:${name}:end -->`;
  assert.equal(text.split(start).length, 2, `Missing or duplicate ${name} start`);
  assert.equal(text.split(end).length, 2, `Missing or duplicate ${name} end`);
  assert(text.indexOf(end) > text.indexOf(start), `Reversed ${name} block`);
  return text.slice(0, text.indexOf(start) + start.length) + '\n' + body + '\n' + text.slice(text.indexOf(end));
}

export function checkOrderContract({sync = false} = {}) {
  const catalog = readJSON(path.join(base, 'scenario-catalog.json'));
  validateFixture(readJSON(path.join(base, 'fixture.json')), readJSON(path.join(base, 'expectations.json')));
  const native=readJSON(path.join(root,nativeReceiptPath));
  validateNativeReceipt(native,root);
  validateCatalog(catalog,native);
  const p1=readJSON(path.join(root,p1ReceiptPath));validateP1Receipt(p1,root);
  const p1Catalog=readJSON(path.join(base,'p1/scenario-catalog.json'));
  const complete=readJSON(path.join(root,completionReceiptPath));validateCompletionReceipt(complete,root);
  const completeCatalog=readJSON(path.join(base,'p1-complete/scenario-catalog.json'));
  const pages=readJSON(path.join(root,pagesReceiptPath));validatePagesReceipt(pages,root);
  const pagesCatalog=readJSON(path.join(base,'p2-pages/scenario-catalog.json'));
  const insights=readJSON(path.join(root,insightsReceiptPath));validateInsightsReceipt(insights,root);
  const insightsCatalog=readJSON(path.join(base,'p2-insights/scenario-catalog.json'));
  const isolation=readJSON(path.join(root,isolationReceiptPath));validateIsolationReceipt(isolation,root);
  const isolationCatalog=readJSON(path.join(base,'p2-isolation/scenario-catalog.json'));
  const stock=readJSON(path.join(root,stockReceiptPath));validateStockReceipt(stock,root);
  const stockCatalog=readJSON(path.join(base,'p2-stock/scenario-catalog.json'));
  const faults=readJSON(path.join(root,faultsReceiptPath));validateFaultsReceipt(faults,root);
  const stress=readJSON(path.join(root,stressReceiptPath));validateStressReceipt(stress,root);
  const faultsCatalog=readJSON(path.join(base,'p2-faults/scenario-catalog.json'));
  const receipt = readJSON(path.join(base, 'evidence/model-and-assist-2026-10-27.json'));
  validateEvidence(receipt);
  const schoolFile = path.join(root, 'static', receipt.schoolBaseline.receipt);
  assert.equal(sha256(fs.readFileSync(schoolFile)), receipt.schoolBaseline.sha256, 'School baseline changed; review qualification deliberately');
  const school = readJSON(schoolFile);
  const services = fs.readFileSync(path.join(base, receipt.services), 'utf8');
  assert(receipt.files[receipt.services], 'Missing services fingerprint');
  for (const r of catalog.runtimes) assert(services.includes('`' + r.integration.candidateTarget + '`'), `Unadvertised target: ${r.id}`);
  const file = path.join(root, 'docs/core/getting-started/order-workflow.md');
  const source = fs.readFileSync(file, 'utf8');
  let updated = source;
  for (const [name, body] of Object.entries(renderTables(catalog, school,native,p1,p1Catalog,complete,completeCatalog,pages,pagesCatalog,insights,insightsCatalog,isolation,isolationCatalog,stock,stockCatalog,faults,faultsCatalog,stress))) updated = replaceBlock(updated, name, body);
  if (sync) fs.writeFileSync(file, updated);
  else assert.equal(source, updated, 'Order documentation tables are stale; run npm run sync:order-docs');
  return 'Order source, model, Assist, logs and documentation are consistent; native execution 119/119, SQLite 7/7; 14/14 new P2 cases, 742 database checkpoints. Isolation revision: 7/7, 350 database checkpoints; local evaluation/generation only. Stock revision: 7/7, 392 database checkpoints and 42 synchronized rounds. Lifecycle: 7/7, 315 database checkpoints, 147 lock probes; Java JDBC workspace fix pending release. Soak: 7/7, 13,951 requests, 77 snapshots, 49 lock probes, at least 120 seconds per runtime; all pending-release qualifications retained. Order 56/56, 77/77, 91/91, 105/105 and School qualifications retained.';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(checkOrderContract({sync: process.argv.includes('--sync')})); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
