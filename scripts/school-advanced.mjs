import assert from 'node:assert/strict';

// Ordered after the basic entity/action Assist requests. Every field scope is
// from the current School or SchoolType field index, including reverse relations.
export const advancedAssistActions = [
  'query/school_type', 'query/school.student_capacity', 'query/school.active',
  'query/school.school_type', 'query/school.platform', 'query/school.id',
  'query/school.version', 'query/school_type.code', 'query/school_type.school_list',
  'query/school_type.platform',
  'query/platform.name', 'query/platform.school_list',
  'update/platform', 'query/platform.version', 'update/school', 'delete/school', 'list-page/school',
  'expression/school', 'expression/school_type', 'expression/platform',
];

export const advancedPhases = ['bootstrap', 'bootstrap', 'seed', 'query', 'update', 'read-update', 'delete', 'read-delete'];
export const advancedAuditReasons = {
  seed: 'Seed the advanced School fixture', update: 'Approve School capacity revision',
  delete: 'Retire inactive School fixture',
};

export function assertAdvancedCatalog(catalog, expectations) {
  const ids = catalog.cases.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length, 'Scenario catalog has duplicate IDs');
  const expected = Object.entries(expectations).flatMap(([phase, cases]) => Object.keys(cases).map(id => `${phase}/${id}`));
  assert.deepEqual(catalog.cases.map(c => `${c.phase}/${c.id}`).sort(), expected.sort(), 'Catalog and oracle must cover the same scenarios');
  for (const item of catalog.cases) {
    assert(['baseline', 'P0', 'P1', 'P2'].includes(item.priority), `Missing priority: ${item.id}`);
    assert(item.title?.trim() && item.description?.trim(), `Missing documentation: ${item.id}`);
  }
}

function compare(actual, expected, location) {
  if (typeof expected === 'number') {
    assert.equal(typeof actual, 'number', `${location}: expected a native numeric result`);
    assert(Number.isFinite(actual) && Math.abs(actual - expected) <= Math.max(1, Math.abs(expected)) * 1e-9,
      `${location}: got ${actual}, expected ${expected}`);
  } else if (Array.isArray(expected)) {
    assert(Array.isArray(actual), `${location}: expected an array`);
    assert.equal(actual.length, expected.length, `${location}: unexpected row count`);
    expected.forEach((value, index) => compare(actual[index], value, `${location}[${index}]`));
  } else if (expected !== null && typeof expected === 'object') {
    assert(actual && typeof actual === 'object', `${location}: expected an object`);
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), `${location}: missing or extra fields`);
    for (const [key, value] of Object.entries(expected)) compare(actual[key], value, `${location}.${key}`);
  } else assert.equal(actual, expected, location);
}

function parseReports(log) {
  const reports = {};
  for (const line of log.split(/\r?\n/).filter(line => line.startsWith('SCHOOL_CASE '))) {
    const {case: name, value} = JSON.parse(line.slice('SCHOOL_CASE '.length));
    assert(!Object.hasOwn(reports, name), `Duplicate scenario ${name}`);
    reports[name] = value;
  }
  // SQL does not promise group ordering. Normalize only analytic groups, never
  // page rows or per-parent children, whose order is part of the assertion.
  for (const name of ['groups', 'filtered-groups', 'deleted-groups'])
    if (reports[name]) reports[name].sort((a, b) => a.type - b.type);
  return reports;
}

export function assertAdvancedReports(log, phase, expectations) {
  const reports = parseReports(log);
  compare(reports, expectations[phase] || {}, phase);
  return reports;
}

// Preserve passing siblings when a native process fails or one result disagrees.
export function evaluateAdvancedReports(log, phase, expectations, scenario) {
  const expected = scenario ? {[scenario]: expectations[phase][scenario]} : expectations[phase] || {};
  const cases = {};
  let reports;
  try {
    reports = parseReports(log);
    for (const name of Object.keys(reports)) assert(Object.hasOwn(expected, name), `Unexpected scenario ${name}`);
  } catch (error) {
    for (const name of Object.keys(expected)) cases[name] = {status: 'FAIL', error: error.message};
    return {reports: {}, cases, errors: [error.message]};
  }
  for (const [name, value] of Object.entries(expected)) {
    try {
      assert(Object.hasOwn(reports, name), `Missing native report: ${name}`);
      compare(reports[name], value, `${phase}.${name}`);
      cases[name] = {status: 'PASS', actual: reports[name]};
    } catch (error) { cases[name] = {status: 'FAIL', actual: reports[name], error: error.message}; }
  }
  return {reports, cases, errors: Object.values(cases).filter(c => c.status === 'FAIL').map(c => c.error)};
}

export function assertAdvancedSnapshots(snapshots) {
  assert.equal(snapshots.length, advancedPhases.length, 'Need every advanced process and restart');
  for (const snapshot of snapshots) {
    assert.deepEqual(snapshot.roots, snapshots[0].roots, 'Advanced scenario changed root rows');
    assert.deepEqual(snapshot.constants, snapshots[0].constants, 'Advanced scenario changed constant rows');
  }
  for (const [before, after] of [[0, 1], [2, 3], [4, 5], [6, 7]])
    assert.deepEqual(snapshots[before], snapshots[after], `${advancedPhases[after]} changed persisted rows`);
  const stable = (before, after, changed) => {
    const others = snapshot => snapshot.schools.filter(row => row.name !== changed);
    assert.deepEqual(others(snapshots[before]), others(snapshots[after]), 'Mutation changed another School');
    const previous = snapshots[before].schools.find(row => row.name === changed);
    const current = snapshots[after].schools.find(row => row.name === changed);
    assert.equal(current.id, previous.id, 'Mutation replaced the School identity');
    assert.equal(current.create_time, previous.create_time, 'Mutation changed creation time');
  };
  stable(3, 4, 'Riverside Primary School');
  stable(5, 6, 'Hill Secondary School');
}
