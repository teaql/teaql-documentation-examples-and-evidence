from pathlib import Path
import hashlib, json, shutil

root = Path.cwd()
repo = root/'.alignment/workspaces/teaql-documentation-examples-and-evidence'
cpp = repo/'static/examples/cpp'
art = root/'artifacts/cpp-alignment/model-workflow'
consumer = root/'.alignment/cache/model-workflow/consumer'
workspace = consumer/'workspace'
app = cpp/'school/regeneration'
evidence = cpp/'evidence/2026-12-04-model-workflow'

def digest(file):
    value = hashlib.sha256()
    with file.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024*1024), b''):
            value.update(chunk)
    return value.hexdigest()

record = json.loads((art/'public-fresh-qualified/receipt.json').read_text())
if record['status'] != 'PASS' or record['negativeSqlControls'] != 18 or len(record['commands']) != 27:
    raise RuntimeError('Incomplete native qualification')
if record['phases'][0]['beforeSha256'] != digest(art/'baseline.sqlite'):
    raise RuntimeError('Final prepare did not start from the actual pre-regeneration database')
if record['phases'][0]['beforeSha256'] == record['phases'][0]['afterSha256']:
    raise RuntimeError('Final prepare did not exercise schema addition')
before = json.loads((art/'app-before-regeneration.json').read_text())
after = json.loads((art/'app-after-regeneration.json').read_text())
if before != after:
    raise RuntimeError('Application files changed during regeneration')
sdk = workspace/'cpp_lib_core/lib'
files = {str(p.relative_to(sdk)):digest(p) for p in sorted(sdk.rglob('*')) if p.is_file()}
if files != json.loads((art/'regenerated-sdk.json').read_text())['files']:
    raise RuntimeError('Generated implementation changed after generation')
selection = json.loads((workspace/'build/runtime_selection.json').read_text())
if selection['mode'] != 'release' or '/conan-release/' not in selection['package_directory']:
    raise RuntimeError('Not the public package')
package = Path(selection['package_directory']).parents[2]
identity = dict(status='PASS',runtimeSelection=selection,
    packages=json.loads((art/'packages.json').read_text()),
    archives={str(file.relative_to(package)):dict(bytes=file.stat().st_size,sha256=digest(file)) for file in sorted((package/'lib').glob('*.a'))})
(art/'public-package-identity.json').write_text(json.dumps(identity,indent=2)+'\n')
app.mkdir()
evidence.mkdir()
for name in ['main.cpp','regeneration.cmake','check_database.py','verify.py','README.md']:
    shutil.copyfile(art/name,app/name)
for source_name,source in [('baseline',consumer/'baseline-sdk'),('regenerated',sdk)]:
    shutil.copytree(source,evidence/('sdk/'+source_name))
for file in sorted(art.rglob('*')):
    if file.is_file() and '__pycache__' not in file.parts and file.suffix != '.pyc':
        destination = evidence/file.relative_to(art)
        destination.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(file,destination)
source_hashes = {str(file.relative_to(cpp)):digest(file) for file in sorted(app.iterdir()) if file.is_file()}
for name,key in [('main.cpp','sourceSha256'),('verify.py','verifierSha256'),('check_database.py','checkerSha256')]:
    if digest(app/name) != record[key]:
        raise RuntimeError('Qualified input differs: '+name)
evidence_hashes = {str(file.relative_to(evidence)):digest(file) for file in sorted(evidence.rglob('*')) if file.is_file()}
receipt = dict(schemaVersion=1,status='QUALIFIED_ADDITIVE_SQLITE_MODEL_REGENERATION',
    publicRuntimeCommit='d0730d124d4f3a0970e137df7eea25c63730c033',
    publicGeneratorCommit='f8e3f23020e054a72c116a4d485223589afe69eb',publicGeneratorBuild='20261203.115143',
    baselineEvaluation=dict(errors=0,warnings=0,suggestions=0),regeneratedEvaluation=dict(errors=0,warnings=0,suggestions=0),
    record='public-fresh-qualified/receipt.json',sourceHashes=source_hashes,evidenceFiles=evidence_hashes,
    modelChange=dict(versionBefore='1.0.0',versionAfter='1.0.1',entity='school',field='inspection_note',declaration='string()?'),
    retainedFailure='First schema oracle expected TEXT, actual nullable VARCHAR(100); full data delta already passed. Exact old source and failure retained; final complete run starts from original baseline DB.',
    limits=['One additive nullable field on file-backed SQLite; no rename/drop/type-change/backfill or concurrent-migration qualification',
            'No runtime package upgrade or general schema migration engine qualification',
            'Four non-SQLite/unset target rejection probes are not runtime provider executions',
            'Native Conan SQLite 3.53.2 and independent Python SQLite '+record['oracleSqliteVersion']+' are separate versions'])
(evidence/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
manifest_path = repo/'examples-manifest.json'
manifest = json.loads(manifest_path.read_text())
old = {row['path']:row for row in manifest['files']}
entries = {}
for file in sorted((repo/'static/examples').rglob('*')):
    if file.is_file() and '__pycache__' not in file.parts and file.suffix != '.pyc':
        logical = str(file.relative_to(repo))
        entries[logical] = dict(path=logical,bytes=file.stat().st_size,sha256=digest(file))
for logical,expected in old.items():
    if entries.get(logical) != expected:
        raise RuntimeError('Historical bytes differ: '+logical)
manifest['additions'].append(dict(scope='static/examples/cpp/school/regeneration/',kind='Public-package School additive optional-field regeneration, app boundary retention and provider rejection probes',record='static/examples/cpp/evidence/2026-12-04-model-workflow/receipt.json',historicalExtractionUnchanged=True))
manifest['files'] = list(entries.values())
manifest['fileCount'] = len(entries)
manifest['totalBytes'] = sum(row['bytes'] for row in entries.values())
manifest_path.write_text(json.dumps(manifest,separators=(',',':'))+'\n')
print(json.dumps(dict(files=manifest['fileCount'],bytes=manifest['totalBytes'],oldUnchanged=len(old),evidenceFiles=len(evidence_hashes),manifestSha256=digest(manifest_path))))
