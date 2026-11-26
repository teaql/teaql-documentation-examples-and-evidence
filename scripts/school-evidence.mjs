import assert from 'node:assert/strict';

export function assertStableSchoolSnapshots(snapshots) {
  assert.equal(snapshots.length, 4, 'Need bootstrap, repeated bootstrap, create and restarted read');
  snapshots.forEach((snapshot, index) => {
    assert.equal(snapshot.roots.length, 1, 'Expected one root');
    assert.equal(snapshot.constants.length, 2, 'Expected two constants');
    assert.equal(snapshot.schools.length, index < 2 ? 0 : 1, 'Unexpected School count');
  });
  assert.deepEqual(snapshots[0], snapshots[1], 'Repeated bootstrap changed seed rows');
  assert.deepEqual(snapshots[2], snapshots[3], 'Restart/read changed persisted rows');
  assert.deepEqual(snapshots[1].roots, snapshots[2].roots, 'Creating a school changed the root');
  assert.deepEqual(snapshots[1].constants, snapshots[2].constants, 'Creating a school changed constants');
}
