from pathlib import Path
import hashlib, json, os, shutil, sqlite3, subprocess

site = Path.cwd()
root = site / '.alignment/cache/cookbook-native-reader-v1'
out = site / 'artifacts/cpp-alignment/cookbook-reader-v1'
checker = site / '.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/check_transactions_current.py'
base = root / 'associations.sqlite'
committed = root / 'transactions.sqlite'
controls = root / 'transaction-controls'
controls.mkdir()
assert json.loads((out / 'receipt.json').read_text())['status'] == 'FAIL'
shutil.copyfile(out / 'receipt.json', out / 'first-native-attempt.json')
record = dict(status='RUNNING', checkerSha256=hashlib.sha256(checker.read_bytes()).hexdigest(),
              originalCheckerUnchanged=True, firstFailure='transactions-sql-False.stderr',
              purpose='Repair row-order false rejection while retaining every actual field assertion', commands=[])
def run(label, database, optimized, expected):
    args = ['python3', *(['-O'] if optimized else []), str(checker), str(base), str(database)]
    with (out / (label + '.stdout')).open('w') as a, (out / (label + '.stderr')).open('w') as b:
        p = subprocess.run(args, stdout=a, stderr=b, timeout=30)
    record['commands'].append(dict(label=label, args=args, exitCode=p.returncode, expectedExitCode=expected,
                                  optimization=optimized))
    (out / 'current-transaction-checker.json').write_text(json.dumps(record, indent=2) + '\n')
    if p.returncode != expected:
        raise RuntimeError('Unexpected comparison result: ' + label)
for optimized in [False, True]:
    run('current-positive-' + str(optimized), committed, optimized, 0)
mutations = {
    'wrong-address': "UPDATE school_data SET address='Wrong persisted address' WHERE id=1",
    'wrong-version': 'UPDATE school_data SET version=version+1 WHERE id=1',
    'wrong-update-time': 'UPDATE school_data SET update_time=0 WHERE id=1',
    'changed-create-time': 'UPDATE school_data SET create_time=create_time+1 WHERE id=1',
    'changed-name': "UPDATE school_data SET name='Changed root School name' WHERE id=1",
    'other-address': "UPDATE school_data SET address='Changed unrelated address' WHERE id=2",
    'other-capacity': 'UPDATE school_data SET student_capacity=student_capacity+1 WHERE id=2',
    'other-active': 'UPDATE school_data SET active=1-active WHERE id=2',
    'root-name': "UPDATE platform_data SET name='Unexpected Platform' WHERE id=1",
    'root-version': 'UPDATE platform_data SET version=version+1 WHERE id=1',
    'constant-name': "UPDATE school_type_data SET name='Unexpected constant' WHERE id=1001",
    'id-floor': "UPDATE teaql_id_space SET current_level=current_level+1 WHERE type_name='school'",
    'missing-other-row': 'DELETE FROM school_data WHERE id=2',
    'extra-table': 'CREATE TABLE unexpected_table (id INTEGER PRIMARY KEY)',
}
for label, sql in mutations.items():
    database = controls / (label + '.sqlite')
    with sqlite3.connect(committed.resolve().as_uri() + '?mode=ro', uri=True) as source, sqlite3.connect(database) as target:
        source.backup(target)
        target.execute(sql)
        target.commit()
    for optimized in [False, True]:
        run('current-negative-' + label + '-' + str(optimized), database, optimized, 1)
record.update(status='PASS', positiveExecutions=2, corruptionCopies=len(mutations), negativeExecutions=len(mutations)*2,
              fixturesRetained=True, sourceFilesUnchanged=True)
(out / 'current-transaction-checker.json').write_text(json.dumps(record, indent=2) + '\n')
print('CURRENT_TRANSACTION_CHECKER_PASS', record['positiveExecutions'], record['negativeExecutions'])
