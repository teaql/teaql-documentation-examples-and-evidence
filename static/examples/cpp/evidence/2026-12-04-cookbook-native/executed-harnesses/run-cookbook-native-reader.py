from pathlib import Path
import hashlib, json, os, sqlite3, subprocess, time

site = Path.cwd()
root = site / '.alignment/cache/cookbook-native-reader-v1'
out = site / 'artifacts/cpp-alignment/cookbook-reader-v1'
workspace = root / 'workspace'
record = json.loads((out / 'receipt.json').read_text())
assert record['status'] == 'BUILD_READY_NOT_NATIVE_QUALIFICATION'
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
graph = json.loads((out / 'conan.stdout').read_text())['graph']['nodes']
packages = [row for row in graph.values() if row.get('package_id')]
pins = json.loads((site / 'cpp-documentation-sources.lock.json').read_text())['runtime']['conanPackages']
assert len(packages) == len(pins) == 2
for pin in pins:
    row = next(r for r in packages if r['ref'] == pin['ref'])
    for key in ['rrev', 'package_id', 'prev']:
        assert row[key] == pin[key], key
    for key, value in pin['settings'].items():
        assert row['settings'][key] == value
runtime = next(row for row in packages if row['ref'].startswith('teaql-cpp/'))
folder = Path(runtime['package_folder'])
installed = {str(p.relative_to(folder)): sha(p) for p in folder.rglob('*') if p.is_file()}
assert len(installed) == 338 and sum(name.endswith('.a') for name in installed) == 6
record['publicPackages'] = [{k: row[k] for k in ['ref', 'rrev', 'package_id', 'prev', 'settings', 'package_folder']} for row in packages]
record['publicRuntimeFiles'] = installed
record['binaries'] = {name: sha(workspace / 'build/cpp_app_console' / name)
                      for name in ['teaql_school_oracle', 'teaql_school_advanced', 'teaql_school_transactions']}
record['runtimeSelection'] = {p.name: json.loads(p.read_text()) for p in (workspace / 'build').glob('*runtime*.json')}
def run(label, args):
    start = time.monotonic()
    env = dict(os.environ, TEAQL_LOG_FORMAT='json', TEAQL_LOG_ENDPOINT=str(out / (label + '.runtime.log')))
    with (out / (label + '.stdout')).open('w') as o, (out / (label + '.stderr')).open('w') as e:
        p = subprocess.run([str(a) for a in args], cwd=workspace, stdout=o, stderr=e, env=env, timeout=180)
    record['commands'].append(dict(label=label, args=[str(a) for a in args], exitCode=p.returncode,
                                  seconds=round(time.monotonic()-start, 3),
                                  stdoutSha256=sha(out / (label + '.stdout')), stderrSha256=sha(out / (label + '.stderr'))))
    record['status'] = 'FAIL' if p.returncode else 'RUNNING'
    (out / 'receipt.json').write_text(json.dumps(record, indent=2) + '\n')
    print(label, p.returncode, flush=True)
    if p.returncode:
        raise SystemExit(p.returncode)
binary = workspace / 'build/cpp_app_console'
database = root / 'associations.sqlite'
fixtures = root / 'source/school/advanced'
cpp = root / 'source/cpp'
run('seed', [binary / 'teaql_school_oracle', 'seed', database])
run('query', [binary / 'teaql_school_oracle', 'query', database])
run('original-query-cases', ['python3', cpp / 'check_school_cases.py', 'query', out / 'query.stdout',
                           fixtures / 'scenario-catalog.json', fixtures / 'expectations.json',
                           '--output', out / 'original-query-cases.json'])
for optimized in [False, True]:
    run('query-sql-' + str(optimized), ['python3', *(['-O'] if optimized else []),
        cpp / 'check_school_oracle.py', database, 'query', fixtures / 'fixture.json'])
run('advanced', [binary / 'teaql_school_advanced', database, workspace / 'cpp_lib_core/lib/teaql-i18n.json'])
for optimized in [False, True]:
    run('advanced-sql-' + str(optimized), ['python3', *(['-O'] if optimized else []),
        cpp / 'check_school_oracle.py', database, 'query', fixtures / 'fixture.json'])
transaction_db = root / 'transactions.sqlite'
assert not transaction_db.exists()
with sqlite3.connect(database.resolve().as_uri() + '?mode=ro', uri=True) as before, sqlite3.connect(transaction_db) as after:
    before.backup(after)
run('transactions', [binary / 'teaql_school_transactions', transaction_db])
for optimized in [False, True]:
    run('transactions-sql-' + str(optimized), ['python3', *(['-O'] if optimized else []),
        cpp / 'check_transactions.py', database, transaction_db])
sdk = workspace / 'cpp_lib_core/lib'
after = {str(p.relative_to(sdk)): sha(p) for p in sdk.rglob('*') if p.is_file()}
assert after == record['sdkBefore']
assert {str(p.relative_to(folder)): sha(p) for p in folder.rglob('*') if p.is_file()} == installed
record.update(status='PASS_WITH_EXPLICIT_SCOPE', sdkAfter=after, childrenCompletedAndReaped=True,
    queryCases=json.loads((out / 'original-query-cases.json').read_text()),
    limits=['No pagination rerun or revision of public full-oracle FAIL 33/34',
            'No N+1/query-count scaling proof from relation-shape results',
            'Synchronous audit sink probe is not durable outbox or exporter qualification',
            'No new provider/host/tenant/remote-service qualification'])
(out / 'receipt.json').write_text(json.dumps(record, indent=2) + '\n')
print('COOKBOOK_NATIVE_REUSE_PASS', len(record['queryCases']['cases']), 'original query cases; SDK/public packages unchanged')
