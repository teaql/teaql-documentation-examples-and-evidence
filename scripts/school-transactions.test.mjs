import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {readReadyRecords, checkWorkers, checkTransactionSnapshot, checkRollbackOrder} from './school-transactions.mjs';
const before = {roots: [{id: 1, name: 'Campus Learning Platform', version: 1, create_time: 'original', update_time: 'original'}],
  constants: [{id: 1001, version: 1}], schools: [
    {id: 1, name: 'Riverside Primary School', student_capacity: 800, version: 1, create_time: 'original', update_time: 'original'},
    {id: 2, name: 'North Primary School', student_capacity: 300, version: 1, create_time: 'original', update_time: 'original'}]};
const workers = [
  {worker: 'a', target: 'Riverside Primary School', observedVersion: 1, outcome: 'committed', conflictReason: ''},
  {worker: 'b', target: 'Riverside Primary School', observedVersion: 1, outcome: 'conflict', conflictReason: 'Optimistic version conflict'}];
test('concurrent acceptance requires the same original version and exactly one winner', () => {
  assert.deepEqual(checkWorkers(workers, 'concurrent-same'), {committed: 1, conflicts: 1, observedVersions: [1, 1]});
  for (const change of [{observedVersion: 2}, {conflictReason: 'database is locked during UPDATE School version'}, {conflictReason: 'SQLITE_BUSY version update'}, {outcome: 'committed', conflictReason: ''}, {outcome: 'busy'}, {worker: 'a'}, {target: 'North Primary School'}])
    assert.throws(() => checkWorkers([workers[0], {...workers[1], ...change}], 'concurrent-same'));
});
test('independent records must both commit', () => {
  const separate = [workers[0], {...workers[1], target: 'North Primary School', outcome: 'committed', conflictReason: ''}];
  checkWorkers(separate, 'concurrent-distinct');
  assert.throws(() => checkWorkers(workers, 'concurrent-distinct'));
});
test('rollback keeps the competing School revision and restores every Platform field', () => {
  const after = structuredClone(before); Object.assign(after.schools[0], {student_capacity: 801, version: 2, update_time: 'revised'});
  checkTransactionSnapshot(before, after, 'transaction-rollback');
  for (const change of [{name: 'Transactional Campus'}, {version: 2}, {update_time: 'leaked'}]) {
    const leaked = structuredClone(after); Object.assign(leaked.roots[0], change);
    assert.throws(() => checkTransactionSnapshot(before, leaked, 'transaction-rollback'));
  }
  assert.throws(() => checkTransactionSnapshot(before, before, 'transaction-rollback'));
});
test('successful graph changes both entities and no unrelated fields', () => {
  const after = structuredClone(before); Object.assign(after.roots[0], {name: 'Transactional Campus', version: 2, update_time: 'revised'});
  Object.assign(after.schools[0], {student_capacity: 810, version: 2, update_time: 'revised'});
  checkTransactionSnapshot(before, after, 'transaction-commit');
  after.schools[1].student_capacity = 500;
  assert.throws(() => checkTransactionSnapshot(before, after, 'transaction-commit'));
});
test('database value must match the native winning worker', () => {
  const after = structuredClone(before); Object.assign(after.schools[0], {student_capacity: 811, version: 2});
  checkTransactionSnapshot(before, after, 'concurrent-same', workers);
  after.schools[0].student_capacity = 822;
  assert.throws(() => checkTransactionSnapshot(before, after, 'concurrent-same', workers));
});
test('rollback evidence must contain an earlier parent update in the same attempt', () => {
  checkRollbackOrder('SCHOOL_GRAPH_ATTEMPT\nUPDATE "platform_data" SET name=?\nUPDATE school_data SET student_capacity=?');
  for (const log of ['UPDATE platform_data SET name=?\nSCHOOL_GRAPH_ATTEMPT\nUPDATE school_data SET x=?',
    'SCHOOL_GRAPH_ATTEMPT\nUPDATE school_data SET x=?\nUPDATE platform_data SET name=?',
    'SCHOOL_GRAPH_ATTEMPT\nSELECT * FROM platform_data']) assert.throws(() => checkRollbackOrder(log));
});

test('partial readiness files never release the barrier', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'school-barrier-'));
  try {
    assert.equal(readReadyRecords(dir), null);
    fs.writeFileSync(path.join(dir, 'a.ready'), '{"observedVersion":1}');
    fs.writeFileSync(path.join(dir, 'b.ready'), '{"observedVersion":');
    assert.equal(readReadyRecords(dir), null);
    fs.writeFileSync(path.join(dir, 'b.ready'), '{"observedVersion":1}');
    assert.deepEqual(readReadyRecords(dir), [{observedVersion: 1}, {observedVersion: 1}]);
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
});
