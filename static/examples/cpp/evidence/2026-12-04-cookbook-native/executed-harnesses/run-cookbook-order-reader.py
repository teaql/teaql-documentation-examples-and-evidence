from pathlib import Path
import hashlib, json, os, subprocess

site = Path.cwd()
root = site / '.alignment/cache/cookbook-native-reader-v1'
out = site / 'artifacts/cpp-alignment/cookbook-reader-v1'
workspace = root / 'order-workspace'
record = json.loads((out / 'order-build-receipt.json').read_text())
assert record['status'] == 'BUILD_READY_NOT_NATIVE_QUALIFICATION'
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
pins = json.loads((site / 'cpp-documentation-sources.lock.json').read_text())['runtime']['conanPackages']
graph = json.loads((out / 'order-conan.stdout').read_text())['graph']['nodes']
packages = [row for row in graph.values() if row.get('package_id')]
assert len(packages) == len(pins) == 2
for pin in pins:
    actual = next(row for row in packages if row['ref'] == pin['ref'])
    assert all(actual[key] == pin[key] for key in ['rrev', 'package_id', 'prev'])
    assert all(actual['settings'][key] == value for key, value in pin['settings'].items())
record['publicPackages'] = [{k: row[k] for k in ['ref', 'rrev', 'package_id', 'prev', 'settings', 'package_folder']} for row in packages]
record['runtimeSelection'] = json.loads((workspace / 'build/runtime_selection.json').read_text())
assert record['runtimeSelection']['mode'] == 'release'
binary = workspace / 'build/cpp_app_console/teaql_console'
record['binarySha256'] = sha(binary)
database = root / 'order.sqlite'
assert not database.exists()
def run(label, args):
    with (out / (label + '.stdout')).open('w') as a, (out / (label + '.stderr')).open('w') as b:
        p = subprocess.run([str(arg) for arg in args], cwd=workspace, stdout=a, stderr=b, timeout=180,
            env=dict(os.environ, TEAQL_LOG_FORMAT='json', TEAQL_LOG_ENDPOINT=str(out / (label + '.runtime.log'))))
    record['commands'].append(dict(label=label, args=[str(arg) for arg in args], exitCode=p.returncode,
        stdoutSha256=sha(out / (label + '.stdout')), stderrSha256=sha(out / (label + '.stderr'))))
    record['status'] = 'FAIL' if p.returncode else 'RUNNING'
    (out / 'order-native-reuse.json').write_text(json.dumps(record, indent=2) + '\n')
    print(label, p.returncode, flush=True)
    if p.returncode:
        raise SystemExit(p.returncode)
run('order-seed', [binary, 'seed', database])
for optimized in [False, True]:
    run('order-seed-sql-' + str(optimized), ['python3', *(['-O'] if optimized else []),
        site / 'static/examples/cpp/check_database.py', '--model', 'order', '--database', database,
        '--fixtures', site / 'static/examples'])
run('order-readback', [binary, 'readback', database])
for optimized in [False, True]:
    run('order-readback-sql-' + str(optimized), ['python3', *(['-O'] if optimized else []),
        site / 'static/examples/cpp/check_database.py', '--model', 'order', '--database', database,
        '--fixtures', site / 'static/examples', '--compare', out / 'order-seed-sql-False.stdout'])
sdk = workspace / 'cpp_lib_core/lib'
after = {str(p.relative_to(sdk)): sha(p) for p in sdk.rglob('*') if p.is_file()}
assert after == record['sdkBefore']
record.update(status='PASS_WITH_EXPLICIT_SCOPE', sdkAfter=after, childrenCompletedAndReaped=True,
    observed='Original Order graph confirmation/removal, total 2500, root version2, child tombstone -2, new-process readback',
    scope='Reused exact original compiled source/complete generated model; not a renewal of seven-runtime campaigns or full isolation acceptance')
(out / 'order-native-reuse.json').write_text(json.dumps(record, indent=2) + '\n')
print('ORDER_GRAPH_REUSE_PASS')
