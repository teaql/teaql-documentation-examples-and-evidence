from pathlib import Path
import hashlib, json, shutil, subprocess, time

site = Path.cwd()
root = site / '.alignment/cache/cookbook-native-reader-v1'
out = site / 'artifacts/cpp-alignment/cookbook-reader-v1'
workspace = root / 'order-workspace'
record = json.loads((out / 'receipt.json').read_text())
assert not workspace.exists()
record['disposable'].append(str(workspace / 'build'))
(out / 'receipt.json').write_text(json.dumps(record, indent=2) + '\n')
shutil.copytree(site / '.alignment/cache/native-runner/order/workspace', workspace,
                ignore=shutil.ignore_patterns('build'))
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(workspace / 'cpp_app_console/src/main.cpp') == sha(site / 'static/examples/cpp/order/main.cpp')
sdk = workspace / 'cpp_lib_core/lib'
actual = {str(p.relative_to(sdk)): sha(p) for p in sdk.rglob('*') if p.is_file()}
retained = site / 'static/examples/cpp/evidence/2026-12-04-secure-document/sdk'
expected = {str(p.relative_to(retained)): sha(p) for p in retained.rglob('*') if p.is_file()}
assert actual == expected and len(actual) == 13
result = dict(status='PREPARING', sdkBefore=actual, sourceSha256=sha(workspace / 'cpp_app_console/src/main.cpp'),
              modelSha256=sha(site / 'static/examples/cpp/order/model.xml'), reusedOriginalGeneratedWorkspace=True, commands=[])
for label, args in [
    ('order-conan', ['conan', 'install', '.', '-r', 'teaql', '--build=never', '-pr:h', 'profiles/linux-x86_64-clang23-debug',
                     '-pr:b', 'profiles/linux-x86_64-clang23-debug', '-of', 'build/conan', '--format=json']),
    ('order-configure', ['cmake', '-S', '.', '-B', 'build', '-G', 'Ninja', '-DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake',
                         '-DCMAKE_BUILD_TYPE=Debug', '-DTEAQL_RUNTIME_MODE=release', '-DTEAQL_RUNTIME_SOURCE=']),
    ('order-build', ['cmake', '--build', 'build', '--target', 'teaql_console', 'teaql_console_smoke', '--parallel', '2']),
    ('order-ctest', ['ctest', '--test-dir', 'build', '--output-on-failure', '--no-tests=error']),
]:
    start = time.monotonic()
    with (out / (label + '.stdout')).open('w') as a, (out / (label + '.stderr')).open('w') as b:
        p = subprocess.run(args, cwd=workspace, stdout=a, stderr=b)
    result['commands'].append(dict(label=label, args=args, exitCode=p.returncode, seconds=round(time.monotonic()-start, 3)))
    result['status'] = 'FAIL' if p.returncode else 'PREPARING'
    (out / 'order-build-receipt.json').write_text(json.dumps(result, indent=2) + '\n')
    print(label, p.returncode, flush=True)
    if p.returncode:
        raise SystemExit(p.returncode)
result['status'] = 'BUILD_READY_NOT_NATIVE_QUALIFICATION'
(out / 'order-build-receipt.json').write_text(json.dumps(result, indent=2) + '\n')
