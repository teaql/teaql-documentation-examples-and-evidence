from pathlib import Path
import hashlib, json, os, re, shutil, subprocess, time

site = Path.cwd()
consumer = site / '.alignment/cache/cookbook-native-reader-v1'
out = site / 'artifacts/cpp-alignment/cookbook-reader-v1'
consumer.mkdir()
out.mkdir()
workspace = consumer / 'workspace'
record = dict(status='PREPARING', freeBytesBefore=os.statvfs(site).f_bavail * os.statvfs(site).f_frsize,
              sourceSnapshotCommit='7b32fdbcfd1ed4260f3b5f53502f9044b661f01c',
              originalModelAndSdkReused=True, nativeScope='Original School query/selected advanced tasks and audit transaction consumer rerun',
              disposable=[str(workspace / 'build')], registeredBeforeCreation=True,
              preserve=['All model/SDK/Assist, original fixture/oracles, source, databases, diagnostics and compact evidence'], commands=[])
(out / 'receipt.json').write_text(json.dumps(record, indent=2) + '\n')
origin = site / '.alignment/cache/current-school-guide-reader/workspace'
shutil.copytree(origin, workspace, ignore=shutil.ignore_patterns('build'))
source = consumer / 'source'
shutil.copytree(site / 'static/examples/cpp', source / 'cpp')
# Copying retained byte fixtures is not emitted-source API discovery.
# Only the small maintained application files below participate in this build.
fixtures = source / 'school/advanced'
fixtures.mkdir(parents=True)
for name in ['fixture.json', 'scenario-catalog.json', 'expectations.json']:
    shutil.copyfile(site / 'static/examples/school/advanced' / name, fixtures / name)
sdk = workspace / 'cpp_lib_core/lib'
identity = {str(p.relative_to(sdk)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sdk.rglob('*') if p.is_file()}
expected = json.loads((site / 'artifacts/cpp-alignment/annotation-matrix/sdk-identities.json').read_text())['baseline']
assert identity == expected and len(identity) == 13
record['sdkBefore'] = identity
app = workspace / 'cpp_app_console/CMakeLists.txt'
text = re.sub(r'\ninclude\([^\n]+\)\n', '\n', app.read_text())
text += '\ninclude("' + str(source / 'cpp/school/oracle.cmake') + '")\n'
text += 'include("' + str(source / 'cpp/school/advanced.cmake') + '")\n'
app.write_text(text)
record['sources'] = {str(p.relative_to(source)): hashlib.sha256(p.read_bytes()).hexdigest()
    for p in [source / 'cpp/school/oracle.cpp', source / 'cpp/school/advanced.cpp', source / 'cpp/school/transactions.cpp',
              source / 'cpp/school/oracle.cmake', source / 'cpp/school/advanced.cmake', source / 'cpp/school/pagination_guide.hpp',
              source / 'cpp/check_transactions.py', source / 'cpp/check_school_oracle.py', source / 'cpp/check_school_cases.py']}
def run(label, args):
    start = time.monotonic()
    with (out / (label + '.stdout')).open('w') as o, (out / (label + '.stderr')).open('w') as e:
        p = subprocess.run(args, cwd=workspace, stdout=o, stderr=e)
    record['commands'].append(dict(label=label, args=args, exitCode=p.returncode, seconds=round(time.monotonic()-start, 3)))
    record['status'] = 'FAILED' if p.returncode else 'PREPARING'
    (out / 'receipt.json').write_text(json.dumps(record, indent=2) + '\n')
    print(label, p.returncode, flush=True)
    if p.returncode:
        raise SystemExit(p.returncode)
run('conan', ['conan', 'install', '.', '-r', 'teaql', '--build=never', '-pr:h', 'profiles/linux-x86_64-clang23-debug',
              '-pr:b', 'profiles/linux-x86_64-clang23-debug', '-of', 'build/conan', '--format=json'])
run('configure', ['cmake', '-S', '.', '-B', 'build', '-G', 'Ninja', '-DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake',
                  '-DCMAKE_BUILD_TYPE=Debug', '-DTEAQL_RUNTIME_MODE=release', '-DTEAQL_RUNTIME_SOURCE='])
run('build', ['cmake', '--build', 'build', '--target', 'teaql_school_oracle', 'teaql_school_advanced',
             'teaql_school_transactions', 'teaql_console_smoke', '--parallel', '2'])
run('ctest', ['ctest', '--test-dir', 'build', '--output-on-failure', '--no-tests=error'])
record['status'] = 'BUILD_READY_NOT_NATIVE_QUALIFICATION'
(out / 'receipt.json').write_text(json.dumps(record, indent=2) + '\n')
