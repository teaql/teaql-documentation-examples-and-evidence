import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {assertAdvancedReports, evaluateAdvancedReports, assertAdvancedSnapshots, assertAdvancedCatalog} from './school-advanced.mjs';

const expected = JSON.parse(fs.readFileSync(new URL('../static/examples/school/advanced/expectations.json', import.meta.url)));
const log = rows => Object.entries(rows).map(([name, value]) => `SCHOOL_CASE ${JSON.stringify({case: name, value})}`).join('\n');

test('prioritized catalog covers every oracle case exactly once', () => {
  const catalog = JSON.parse(fs.readFileSync(new URL('../static/examples/school/advanced/scenario-catalog.json', import.meta.url)));
  assertAdvancedCatalog(catalog, expected);
  for (const change of [c => c.cases.pop(), c => c.cases.push(c.cases[0]), c => c.cases[0].phase = 'read-delete']) {
    const wrong = structuredClone(catalog); change(wrong);
    assert.throws(() => assertAdvancedCatalog(wrong, expected));
  }
});

test('all native case reports match the shared oracle; SQL group ordering is irrelevant', () => {
  for (const phase of Object.keys(expected)) assertAdvancedReports(log(expected[phase]), phase, expected);
  const query = structuredClone(expected.query);
  query.groups.reverse();
  assertAdvancedReports(log(query), 'query', expected);
});

for (const [name, mutate] of [
  ['filtered page total', q => q.pagination.total = 5],
  ['stable page ordering', q => q.pagination.names.reverse()],
  ['group average', q => q.groups[0].average = 533],
  ['relation sum', q => q['relation-metrics'].PRIMARY.total = 1700],
  ['zero facet bucket', q => delete q.facets.includeAll.SECONDARY],
  ['matched-only facet', q => q.facets.matchedOnly.SECONDARY = 0],
  ['per-parent Top-N', q => q['top-n'].SECONDARY = q['top-n'].PRIMARY],
  ['empty tail count', q => q['page-boundaries'].totals[3] = 0],
  ['duplicate page boundary', q => q['page-boundaries'].pages[1][0] = q['page-boundaries'].pages[0][1]],
  ['no-match total', q => q['empty-page'].total = 5],
  ['empty facet domain', q => delete q['empty-facets'].includeAll.SECONDARY],
  ['parent removed by child filter', q => delete q['filtered-children'].PRIMARY],
  ['negative relation predicate', q => q['relation-predicates'].excluding = q['relation-predicates'].matching],
  ['filtered aggregate scope', q => q['filtered-groups'][0].count = 3],
  ['blank intent accepted', q => q['blank-intent'].blankPurpose = false],
  ['OFFSET masquerading as a cursor', q => q['continuous-ascending'].plans[1] = 'OFFSET_FALLBACK:CACHE_MISS'],
  ['ID set rebuilt on random jump', q => q['id-set-jump'].plans[1] = 'ID_SET_BUILD'],
  ['truncated set reported exact', q => q['id-set-overflow'].totals[0] = 3],
  ['lost overflow plan', q => q['id-set-overflow'].plans[0] = 'ID_SET_FALLBACK_UNSUPPORTED_SHAPE'],
  ['predicate identity collision', q => q['id-set-isolation'].plans[1] = 'ID_SET_HIT'],
  ['empty set not retained', q => q['id-set-empty'].plans[1] = 'ID_SET_BUILD'],
  ['missing native scenario', q => delete q.relations],
]) test(`rejects incorrect ${name}`, () => {
  const query = structuredClone(expected.query); mutate(query);
  assert.throws(() => assertAdvancedReports(log(query), 'query', expected));
});

test('rejects stale writes that succeed and missing deleted-row retrieval', () => {
  assert.throws(() => assertAdvancedReports(log({'stale-write': {rejected: false}, update: expected.update.update}), 'update', expected));
  assert.throws(() => assertAdvancedReports(log({'read-delete': {visible: 0, deleted: 0}}), 'read-delete', expected));
});

test('post-delete reads reject tombstone leakage and child-to-parent scope leakage', () => {
  for (const change of [
    c => c['deleted-groups'][1].count = 2,
    c => c['deleted-metrics'].SECONDARY.total = 1700,
    c => c['deleted-facets'].platforms['Campus Learning Platform'] = 5,
    c => c['deleted-children'].SECONDARY.push('Hill Secondary School'),
    c => delete c['deleted-child-tombstones'].PRIMARY,
  ]) {
    const wrong = structuredClone(expected['read-delete']); change(wrong);
    assert.throws(() => assertAdvancedReports(log(wrong), 'read-delete', expected));
  }
  const reversed = structuredClone(expected['read-delete']); reversed['deleted-groups'].reverse();
  assertAdvancedReports(log(reversed), 'read-delete', expected);
});

test('partial native failure preserves successful sibling cases', () => {
  const result = evaluateAdvancedReports(log({update: expected.update.update}), 'update', expected);
  assert.equal(result.cases.update.status, 'PASS');
  assert.equal(result.cases['stale-write'].status, 'FAIL');
  assert.match(result.errors[0], /Missing native report/);
});

test('isolated scenario requires its report and rejects duplicate or unexpected results', () => {
  assert.equal(evaluateAdvancedReports(log({pagination: expected.query.pagination}), 'query', expected, 'pagination').cases.pagination.status, 'PASS');
  for (const output of ['', log({relations: expected.query.relations}), log({pagination: expected.query.pagination}) + '\n' + log({pagination: expected.query.pagination})]) {
    assert.equal(evaluateAdvancedReports(output, 'query', expected, 'pagination').cases.pagination.status, 'FAIL');
  }
});

function snapshots() {
  const initial = {roots: [{id: 1, version: 1}], constants: [{id: 1001, code: 'PRIMARY'}], schools: []};
  const seeded = structuredClone(initial);
  seeded.schools = [{name: 'Riverside Primary School', id: 2, create_time: 12, version: 1},
    {name: 'Hill Secondary School', id: 3, create_time: 13, version: 1}];
  const updated = structuredClone(seeded); updated.schools[0].version = 2;
  const deleted = structuredClone(updated); deleted.schools[1].version = -2;
  return [initial, initial, seeded, seeded, updated, updated, deleted, deleted].map(s => structuredClone(s));
}

test('accepts stable restarts and rejects seed drift, read mutations and collateral updates', () => {
  assertAdvancedSnapshots(snapshots());
  for (const mutate of [
    s => s[1].roots[0].version++, s => s[3].constants[0].code = 'CHANGED',
    s => s[3].schools[0].version++, s => s[5].schools[0].version++,
    s => s[7].schools[0].version++, s => {s[4].schools[1].version++; s[5].schools[1].version++;},
    s => {s[4].schools[0].id = 99; s[5].schools[0].id = 99;},
  ]) { const result = snapshots(); mutate(result); assert.throws(() => assertAdvancedSnapshots(result)); }
  assert.throws(() => assertAdvancedSnapshots(snapshots().slice(0, 7)));
});
