#!/usr/bin/env python3
"""Complete one installed Linux console bundle from its exact compiler/package inputs.

This is a same-profile handoff example. System glibc/libm/loader remain host
requirements; no runtime package is built/published and no database is bundled.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil


def require(condition, message):
    if not condition:
        raise ValueError(message)


def bundle(prefix, compiler, selection_file, graph_file):
    prefix = prefix.resolve(strict=True)
    compiler = compiler.resolve(strict=True)
    require((prefix / 'bin/teaql_console').is_file(), 'Install the actual console first')
    require(not (prefix / 'lib').exists(), 'Use a new bundle; never overwrite existing libraries')
    selection = json.loads(selection_file.read_text())
    require(selection['mode'] == 'release' and selection['runtime_version'] == '0.2.0',
            'This walkthrough requires the installed 0.2.0 runtime')
    graph = json.loads(graph_file.read_text())
    packages = [row for row in graph['graph']['nodes'].values() if row.get('package_id')]
    require(len(packages) == 2, 'Expected exactly TeaQL and SQLite package binaries')
    require(all(row.get('binary') in {'Download', 'Cache'} for row in packages),
            'No source-built dependency substitute in this bundle')
    teaql = next(row for row in packages if row['ref'].startswith('teaql-cpp/0.2.0#'))
    require((Path(teaql['package_folder']) / 'lib/cmake/teaql_cpp').resolve() ==
            Path(selection['package_directory']).resolve(), 'Package graph/selected runtime differ')
    (prefix / 'lib').mkdir()
    inputs = {}
    for name in ['libstdc++.so.6', 'libgcc_s.so.1']:
        source = (compiler / 'lib' / name).resolve(strict=True)
        require(source.is_relative_to(compiler) and source.is_file(), 'Compiler runtime escaped its prefix')
        shutil.copy2(source, prefix / 'lib' / name)
        inputs['lib/' + name] = str(source)
    license_root = prefix / 'share/licenses'
    license_root.mkdir(parents=True)
    for row in packages:
        name = row['ref'].split('/')[0]
        source = Path(row['package_folder']) / 'licenses'
        require(source.is_dir(), 'Package license input is missing')
        shutil.copytree(source, license_root / name)
    require((compiler / 'share/licenses').is_dir(), 'Compiler runtime license input is missing')
    shutil.copytree(compiler / 'share/licenses', license_root / 'compiler-runtime')
    files = {}
    for file in sorted(prefix.rglob('*')):
        require(not file.is_symlink(), 'Bundle must contain regular payloads rather than cache symlinks')
        if file.is_file():
            files[str(file.relative_to(prefix))] = {
                'bytes': file.stat().st_size,
                'sha256': hashlib.sha256(file.read_bytes()).hexdigest(),
            }
    receipt = {
        'status': 'ASSEMBLED_NOT_YET_EXECUTED', 'runtimeSelection': selection,
        'packages': [{key: row.get(key) for key in ['ref', 'rrev', 'package_id', 'prev', 'binary', 'settings']}
                     for row in packages], 'compilerRuntimeInputs': inputs, 'files': files,
        'scope': 'Native Linux x86_64 matching ABI; system glibc/libm/loader required. Run readback and independent SQL before qualification.',
    }
    (prefix / 'bundle-manifest.json').write_text(json.dumps(receipt, indent=2) + '\n')
    return receipt


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--prefix', required=True, type=Path)
    parser.add_argument('--compiler-prefix', required=True, type=Path)
    parser.add_argument('--runtime-selection', required=True, type=Path)
    parser.add_argument('--conan-graph', required=True, type=Path)
    args = parser.parse_args()
    result = bundle(args.prefix, args.compiler_prefix, args.runtime_selection, args.conan_graph)
    print('CPP_BUNDLE_ASSEMBLED', len(result['files']), 'files; execution still required')
