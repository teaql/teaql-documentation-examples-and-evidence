#!/usr/bin/env bash
set -euo pipefail
if [[ $# -ne 1 ]]; then
    echo 'Usage: bash prepare-toolchain.sh TASK_OWNED_CPP_0_2_0_SOURCE' >&2
    exit 2
fi
python3 - "$1" <<'PY'
import hashlib
import importlib.util
import platform
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile

root = Path(sys.argv[1]).resolve()
if platform.system() != 'Linux' or platform.machine() not in ('x86_64', 'AMD64'):
    raise ValueError('This helper is qualified only for Linux x86_64')
release_scripts = {
    'scripts/toolchains/setup.py': '6485c0b2ff9a37960474983541955283b0172a0fc926a31f0109da82b47437dc',
    'scripts/toolchains/activate.sh': '2b18c9346fb0b32484b8e51425e1fea6ea8e5141bd5f0d29cd73b7f5ead061d9',
}
for relative, digest in release_scripts.items():
    if hashlib.sha256((root / relative).read_bytes()).hexdigest() != digest:
        raise ValueError('Toolchain script differs from public 0.2.0: ' + relative)
# Public teaql-cpp 0.2.0 / d0730d124d4f3a0970e137df7eea25c63730c033.
expected = 'cb872117610ef3606215c9ac92f40382fd21321aedf731249175b8f4ff53c102'
lock = root / 'toolchains.lock.json'
if hashlib.sha256(lock.read_bytes()).hexdigest() != expected:
    raise ValueError('Runtime toolchain lock differs from the documentation qualification')
usage = shutil.disk_usage(root)
print('Toolchain root:', root / '.tools/toolchains', flush=True)
print('Download root:', root / '.tools/toolchain-upgrade', flush=True)
print('Available bytes:', usage.free, flush=True)
if usage.free < 16 * 1024**3:
    raise ValueError('Native toolchain setup requires at least 16 GiB free space')
spec = importlib.util.spec_from_file_location('cpp_release_toolchain', root / 'scripts/toolchains/setup.py')
setup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(setup)
setup.INSTALL.mkdir(parents=True, exist_ok=True)
setup.DOWNLOAD.mkdir(parents=True, exist_ok=True)
for tool in setup.LOCK['tools']:
    if tool['tool'] not in ('llvm', 'gcc', 'cmake', 'ninja'):
        continue
    print('Install/check native tool:', tool['tool'], flush=True)
    setup.install(tool)
    # Only this task-owned tool's exact downloads/intermediates are eligible.
    # install() has completed; there are no background extraction children.
    for package in tool.get('packages', [tool]):
        archive = setup.DOWNLOAD / package['file']
        if archive.is_file():
            intermediates = []
            if tool['tool'] == 'gcc':
                with zipfile.ZipFile(archive) as contents:
                    intermediates = [name for name in contents.namelist()
                                     if name.startswith('pkg-') and name.endswith('.tar.zst')
                                     and Path(name).name == name]
            removed = archive.stat().st_size
            archive.unlink()
            for name in intermediates:
                intermediate = setup.DOWNLOAD / name
                if intermediate.is_file():
                    removed += intermediate.stat().st_size
                    intermediate.unlink()
            print('Reclaimed verified download bytes:', removed, flush=True)
gcc = setup.INSTALL / 'gcc-16.2.0'
(setup.INSTALL / 'llvm-23.1.3/bin/clang++.cfg').write_text(
    f'--gcc-install-dir={gcc}/lib/gcc/x86_64-conda-linux-gnu/16.2.0\n-Wl,-rpath,{gcc}/lib\n')
for relative, expected_version in [('llvm-23.1.3/bin/clang++', '23.1.3'),
                                   ('llvm-23.1.3/bin/clang-scan-deps', '23.1.3'),
                                   ('gcc-16.2.0/bin/g++', '16.2.0'),
                                   ('cmake-4.4.4/bin/cmake', '4.4.4'),
                                   ('ninja-1.13.2/ninja', '1.13.2')]:
    output = subprocess.check_output([str(setup.INSTALL / relative), '--version'], text=True)
    if expected_version not in output:
        raise ValueError('Unexpected native tool: ' + relative)
    print(output.splitlines()[0], flush=True)
print('Activate with: source ' + str(root / 'scripts/toolchains/activate.sh'))
PY
