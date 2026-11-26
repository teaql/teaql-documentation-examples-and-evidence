import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import {base, readJSON, validateFixture, validateCatalog, validateEvidence, replaceBlock, checkOrderContract} from './order-contract.mjs';

const fixture = () => readJSON(path.join(base, 'fixture.json'));
const expected = () => readJSON(path.join(base, 'expectations.json'));
const catalog = () => readJSON(path.join(base, 'scenario-catalog.json'));
const native = () => readJSON(path.join(base, 'evidence/native-sqlite-2026-10-27.json'));
const receipt = () => readJSON(path.join(base, 'evidence/model-and-assist-2026-10-27.json'));

test('checks native Order evidence and preserves historical School qualifications', () => {
  assert.match(checkOrderContract(), /native execution 119\/119/);
});

test('rejects omitted note, collapsed empty text, and a NotLoaded default', () => {
  const missing = fixture();
  delete missing.orders[1].order_note;
  assert.throws(() => validateFixture(missing, expected()), /Missing note/);
  const empty = fixture();
  empty.orders[2].order_note = null;
  assert.throws(() => validateFixture(empty, expected()));
  const hidden = expected();
  hidden.noteReads[3].withNullDefaultOutcome = 'No note';
  assert.throws(() => validateFixture(fixture(), hidden), /missing-field-error/);
});

test('rejects arithmetic, duplicate business keys and fractional quantities', () => {
  for (const mutate of [
    f => { f.orders[0].total_minor += 1; },
    f => { f.orders[0].items[0].line_total_minor += 1; },
    f => { f.orders[0].items[0].quantity = 1.5; },
    f => { f.orders[1].order_number = f.orders[0].order_number; },
    f => { f.orders[0].items[1].sku_code = f.orders[0].items[0].sku_code; },
  ]) {
    const data = fixture();
    mutate(data);
    assert.throws(() => validateFixture(data, expected()));
  }
});

test('rejects wrong post-edit totals and omission of unchanged orders', () => {
  const badTotal = expected();
  badTotal.edit.expectedOrderTotalMinor = 3750;
  assert.throws(() => validateFixture(fixture(), badTotal));
  const missing = expected();
  missing.edit.unchangedOrders.pop();
  assert.throws(() => validateFixture(fixture(), missing));
});

test('requires seven runtime tracks, unique cases and the complete first flow', () => {
  for (const mutate of [
    c => c.runtimes.pop(),
    c => c.cases.push(c.cases[0]),
    c => c.firstFlow.cases.pop(),
    c => { c.runtimes[4].cliKey = 'go'; },
  ]) {
    const data = catalog();
    mutate(data);
    assert.throws(() => validateCatalog(data,native()));
  }
});

test('model and Assist discovery cannot be promoted to native or framework PASS', () => {
  const badNative = catalog();
  badNative.runtimes[0].nativeStatus = 'PASS';
  assert.throws(() => validateCatalog(badNative,native()), /own native receipt/);
  const integration = catalog();
  integration.runtimes[0].integration.status = 'PASS';
  assert.throws(() => validateCatalog(integration,native()));
  const evidence = receipt();
  evidence.nativeExecution.passedRuntimes = 7;
  assert.throws(() => validateEvidence(evidence));
});

test('detects model fingerprint drift and repeated or failed Assist calls', () => {
  const stale = receipt();
  stale.files['model.xml'] = '0'.repeat(64);
  assert.throws(() => validateEvidence(stale), /Evidence changed: model.xml/);
  const duplicate = receipt();
  duplicate.assist[0].calls[1] = duplicate.assist[0].calls[0];
  assert.throws(() => validateEvidence(duplicate));
  const failed = receipt();
  failed.assist[0].calls[0].exitCode = 1;
  assert.throws(() => validateEvidence(failed));
});

test('managed documentation blocks preserve prose and reject ambiguous markers', () => {
  const start = '<!-- order-contract:status:start -->';
  const end = '<!-- order-contract:status:end -->';
  assert.equal(replaceBlock(`Before\n${start}\nold\n${end}\nAfter`, 'status', 'new'),
    `Before\n${start}\nnew\n${end}\nAfter`);
  assert.throws(() => replaceBlock(`${start}${start}${end}`, 'status', 'new'), /duplicate/);
  assert.throws(() => replaceBlock(`${end}${start}`, 'status', 'new'), /Reversed/);
});
