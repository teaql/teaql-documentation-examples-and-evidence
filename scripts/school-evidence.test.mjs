import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertStableSchoolSnapshots } from './school-evidence.mjs';

function phases() {
  const seed = {roots: [{id: 1, version: 1}], constants: [{id: 1001, version: 1}, {id: 1002, version: 1}], schools: []};
  const saved = {...structuredClone(seed), schools: [{id: 1, version: 1, school_type: 1001}]};
  return [seed, structuredClone(seed), saved, structuredClone(saved)];
}
test('accepts stable seed and restart snapshots', () => assertStableSchoolSnapshots(phases()));
test('rejects a compile-only or missing-restart receipt', () => {
  assert.throws(() => assertStableSchoolSnapshots(phases().slice(0, 3)), /restarted read/);
});
test('rejects duplicate roots and empty create results', () => {
  const rows = phases(); rows[0].roots.push({id: 2});
  assert.throws(() => assertStableSchoolSnapshots(rows), /one root/);
  const empty = phases(); empty[2].schools = [];
  assert.throws(() => assertStableSchoolSnapshots(empty), /School count/);
});
test('rejects a bootstrap that increments a constant version', () => {
  const rows = phases(); rows[1].constants[0].version++;
  assert.throws(() => assertStableSchoolSnapshots(rows), /bootstrap changed/);
});
test('rejects a read process that changes the stored foreign key', () => {
  const rows = phases(); rows[3].schools[0].school_type = 1002;
  assert.throws(() => assertStableSchoolSnapshots(rows), /Restart\/read changed/);
});
test('rejects a create operation that changes seeded data', () => {
  const rows = phases(); rows[2].roots[0].version++; rows[3].roots[0].version++;
  assert.throws(() => assertStableSchoolSnapshots(rows), /Creating a school changed the root/);
});
