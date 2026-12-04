from pathlib import Path
import hashlib, json, os, sqlite3, subprocess

site = Path.cwd()
root = site / '.alignment/cache/cookbook-native-reader-v1'
out = site / 'artifacts/cpp-alignment/cookbook-reader-v1'
binary = root / 'workspace/build/cpp_app_console'
base = root / 'basic-school.sqlite'
after = root / 'basic-transactions.sqlite'
assert not base.exists() and not after.exists()
record = dict(status='RUNNING', scope='Documented basic-consumer baseline and original transaction checker, plus maintained checker', commands=[])
def run(label, args):
    with (out / (label + '.stdout')).open('w') as a, (out / (label + '.stderr')).open('w') as b:
        p = subprocess.run([str(arg) for arg in args], stdout=a, stderr=b, timeout=180,
            env=dict(os.environ, TEAQL_LOG_FORMAT='json', TEAQL_LOG_ENDPOINT=str(out / (label + '.runtime.log'))))
    record['commands'].append(dict(label=label, args=[str(arg) for arg in args], exitCode=p.returncode))
    record['status'] = 'FAIL' if p.returncode else 'RUNNING'
    (out / 'basic-transaction-reuse.json').write_text(json.dumps(record, indent=2) + '\n')
    print(label, p.returncode, flush=True)
    if p.returncode:
        raise SystemExit(p.returncode)
run('basic-school-seed', [binary / 'teaql_console', 'seed', base])
run('basic-school-readback', [binary / 'teaql_console', 'readback', base])
for optimized in [False, True]:
    run('basic-school-sql-' + str(optimized), ['python3', *(['-O'] if optimized else []),
        site / 'static/examples/cpp/check_database.py', '--model', 'school', '--database', base,
        '--fixtures', site / 'static/examples'])
with sqlite3.connect(base.resolve().as_uri() + '?mode=ro', uri=True) as before, sqlite3.connect(after) as target:
    before.backup(target)
run('basic-transactions', [binary / 'teaql_school_transactions', after])
for version, checker in [('original', site / 'static/examples/cpp/check_transactions.py'),
    ('current', site / '.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/check_transactions_current.py')]:
    for optimized in [False, True]:
        run('basic-transactions-' + version + '-' + str(optimized), ['python3', *(['-O'] if optimized else []), checker, base, after])
record.update(status='PASS', childrenCompletedAndReaped=True,
    originalFailureRetained='first-native-attempt.json',
    limitation='Original comparator retains row-order false-rejection limitation on the advanced fixture; current comparator separately covers it and 28 negative checks')
(out / 'basic-transaction-reuse.json').write_text(json.dumps(record, indent=2) + '\n')
print('DOCUMENTED_BASIC_TRANSACTION_REUSE_PASS')
