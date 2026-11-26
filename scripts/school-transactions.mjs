import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export function readReadyRecords(barrier) {
  try { return ['a', 'b'].map(w => JSON.parse(fs.readFileSync(path.join(barrier, `${w}.ready`), 'utf8'))); }
  catch (error) {
    // A worker can be between file creation and its first write. Only a complete
    // pair of JSON readiness records can release the common barrier.
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}

export function checkWorkers(workers, scenario) {
  assert.equal(workers.length, 2, 'Need two native workers');
  assert.deepEqual(workers.map(w => w.worker).sort(), ['a', 'b']);
  for (const worker of workers) {
    assert.equal(typeof worker.conflictReason, 'string', 'Retain the actual native conflict reason');
    if (worker.outcome === 'committed') assert.equal(worker.conflictReason, '');
    else {
      assert.match(worker.conflictReason, /version|optimistic|conflict|stale|authoritative persisted state|ConcurrentModifyException/i);
      assert(!/busy|locked|lock timeout|timed out|timeout/i.test(worker.conflictReason), 'Provider lock failures are not optimistic conflicts');
    }
    assert.equal(worker.observedVersion, 1, 'Both workers must load the original version before release');
    assert.equal(worker.target, scenario === 'concurrent-distinct' && worker.worker === 'b' ? 'North Primary School' : 'Riverside Primary School');
  }
  const outcomes = workers.map(w => w.outcome).sort();
  assert.deepEqual(outcomes, scenario === 'concurrent-same' ? ['committed', 'conflict'] : ['committed', 'committed']);
  return {committed: outcomes.filter(x => x === 'committed').length, conflicts: outcomes.filter(x => x === 'conflict').length, observedVersions: [1, 1]};
}

export function checkTransactionSnapshot(before, after, scenario, workers = []) {
  const expected = structuredClone(before);
  const river = expected.schools.find(s => s.name === 'Riverside Primary School');
  if (scenario === 'transaction-commit') {
    expected.roots[0].name = 'Transactional Campus'; expected.roots[0].version = 2;
    river.student_capacity = 810; river.version = 2;
  } else if (scenario === 'transaction-rollback') {
    river.student_capacity = 801; river.version = 2;
  } else {
    checkWorkers(workers, scenario);
    for (const worker of workers.filter(w => w.outcome === 'committed')) {
      const row = expected.schools.find(s => s.name === worker.target);
      row.student_capacity = worker.worker === 'a' ? 811 : 822; row.version = 2;
    }
  }
  // Only successful writes may change update_time; identity, creation time,
  // relations and every other field must remain byte-for-byte equivalent.
  for (const table of ['roots', 'schools']) for (const row of expected[table]) {
    const original = before[table].find(r => r.id === row.id);
    if (row.version !== original.version) {
      const actual = after[table].find(r => r.id === row.id);
      assert(actual?.update_time != null, 'Committed update must retain its timestamp');
      row.update_time = actual.update_time;
    }
  }
  assert.deepEqual(after, expected, `${scenario}: unexpected persisted changes`);
}

export function checkRollbackOrder(log) {
  const attempt = log.split('SCHOOL_GRAPH_ATTEMPT')[1];
  assert(attempt, 'Missing graph attempt boundary');
  const parent = /UPDATE\s+["`\[]?platform_data["`\]]?\s+SET/i.exec(attempt);
  const child = /UPDATE\s+["`\[]?school_data["`\]]?\s+SET/i.exec(attempt);
  assert(parent && child && parent.index < child.index, 'Must observe the Platform write before the conflicting School write');
  return {firstWrite: 'Platform', laterConflict: 'School'};
}

export async function runSchoolTransactions({language, database, before, env, expectations, command, launch, app, output, python, checker}) {
  const cases = {}, results = {}, evidence = [], errors = [];
  for (const scenario of Object.keys(expectations.transaction)) {
    const db = database.replace(/\.sqlite$/, `-${scenario}.sqlite`);
    // SQLite's backup API includes any committed WAL pages. The source is read-only.
    await command(`${language}-${scenario}-clone`, python, ['-c',
      'import sqlite3,sys,pathlib; source=sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True); target=sqlite3.connect(sys.argv[2]); source.backup(target); target.close(); source.close()', database, db]);
    const runEnv = {...env, SCHOOL_DATABASE: db, SCHOOL_SCENARIO: scenario,
      SCHOOL_MANAGEMENT_SERVICE_CORE_DATABASE_URL: language === 'rust' ? `sqlite://${db}` : db};
    const item = {scenario, database: path.basename(db), before, logs: []};
    evidence.push(item);
    try {
      let value;
      if (scenario.startsWith('transaction-')) {
        const [exe, argv] = launch(language, 'transaction', db);
        const log = await command(`${language}-${scenario}`, exe, argv, app, runEnv);
        assert(log.includes('SCHOOL_OK phase=transaction'));
        assert(log.includes('Revise Platform and School atomically') && log.includes('auditReason'), 'Missing audited graph evidence');
        const reports = log.split(/\r?\n/).filter(l => l.startsWith('SCHOOL_CASE ')).map(l => JSON.parse(l.slice(12)));
        assert.equal(reports.length, 1); assert.equal(reports[0].case, scenario); value = reports[0].value;
        if (scenario === 'transaction-rollback') item.writeOrder = checkRollbackOrder(log);
      } else {
        const barrier = fs.mkdtempSync(path.join(output, `${language}-${scenario}-barrier-`));
        const pending = ['a', 'b'].map(worker => {
          const [exe, argv] = launch(language, 'worker', db);
          return command(`${language}-${scenario}-${worker}`, exe, argv, app, {...runEnv, SCHOOL_WORKER: worker, SCHOOL_BARRIER: barrier,
            SCHOOL_TARGET: scenario === 'concurrent-distinct' && worker === 'b' ? 'North Primary School' : 'Riverside Primary School'})
            .then(log => ({log}), error => ({error}));
        });
        const deadline = Date.now() + 45000;
        let barrierError;
        try {
          while (!(item.ready = readReadyRecords(barrier))) {
            assert(Date.now() < deadline, 'Two-worker barrier timeout'); await new Promise(r => setTimeout(r, 20));
          }
          assert.deepEqual(item.ready, [{observedVersion: 1}, {observedVersion: 1}]);
        } catch (error) { barrierError = error; } finally { fs.writeFileSync(path.join(barrier, 'release'), 'release both workers'); }
        const completed = await Promise.all(pending);
        if (barrierError) throw barrierError;
        item.workers = completed.map(({log, error}) => {
          if (error) throw error;
          assert(log.includes('SCHOOL_OK phase=worker'));
          const rows = log.split(/\r?\n/).filter(l => l.startsWith('SCHOOL_WORKER '));
          assert.equal(rows.length, 1); return JSON.parse(rows[0].slice(14));
        });
        value = checkWorkers(item.workers, scenario);
      }
      const after = JSON.parse(await command(`${language}-${scenario}-database`, python, [checker, db, scenario, env.SCHOOL_FIXTURE]));
      item.after = after;
      checkTransactionSnapshot(before, after, scenario, item.workers);
      assert.deepEqual(value, expectations.transaction[scenario]);
      results[scenario] = value; cases[scenario] = {status: 'PASS', actual: value}; item.status = 'PASS';
    } catch (error) {
      item.status = 'FAIL'; item.error = error.message;
      cases[scenario] = {status: 'FAIL', error: error.message}; errors.push(`${scenario}: ${error.message}`);
    }
  }
  return {cases, results, evidence, errors};
}
