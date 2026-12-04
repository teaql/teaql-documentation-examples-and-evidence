from pathlib import Path
import hashlib, json, os, shutil, signal, subprocess, sys, xml.etree.ElementTree as ET

root = Path.cwd()
consumer = root / '.alignment/cache/model-workflow/consumer'
workspace = consumer / 'workspace'
output = root / 'artifacts/cpp-alignment/model-workflow'
records = []
actor = {'agent', 'agent_version', 'llm_provider', 'llm_model', 'skill_version'}

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def semantic(path):
    node = ET.parse(path).getroot()
    def project(element):
        return [element.tag, {k: v for k, v in sorted(element.attrib.items()) if k not in actor},
                [project(child) for child in element]]
    return project(node)

shared = root / 'static/examples/school/model.xml'
baseline = output / 'model-v1.xml'
if semantic(shared) != semantic(baseline):
    raise RuntimeError('Shared School model differs from the evaluated baseline')
(output / 'shared-model-identity.json').write_text(json.dumps(dict(
    status='PASS', sharedModelSha256=digest(shared), baselineModelSha256=digest(baseline),
    comparison='Complete ordered XML semantics, excluding only the five actor provenance attributes'), indent=2)+'\n')

def run(name, args):
    with (output / (name+'.stdout')).open('xb') as stdout, (output / (name+'.stderr')).open('xb') as stderr:
        child = subprocess.Popen(list(map(str, args)), stdout=stdout, stderr=stderr, start_new_session=True)
        try:
            code = child.wait(timeout=180)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGTERM)
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(child.pid, signal.SIGKILL)
                child.wait()
            code = 124
    records.append(dict(name=name, args=list(map(str,args)), exitCode=code,
                        modelSha256=digest(consumer/'models/main.xml')))
    (output/'regeneration-commands.json').write_text(json.dumps(records,indent=2)+'\n')
    if code:
        raise SystemExit(code)
    print(name, 'PASS', flush=True)

model = consumer / 'models/main.xml'
tree = ET.parse(model)
node = tree.getroot()
if node.get('version') != '1.0.0' or node.find('school').get('inspection_note') is not None:
    raise RuntimeError('Expected the unmodified baseline model')
node.set('version', '1.0.1')
node.find('school').set('inspection_note', 'string()?')
temporary = model.with_suffix('.staged')
tree.write(temporary, encoding='UTF-8', xml_declaration=True)
ET.parse(temporary)
temporary.replace(model)

for route, extra in [('evaluate', []), ('cpp-lib-core', ['--output', workspace/'cpp_lib_core']),
                     ('cpp-assist-write/school', []), ('cpp-assist-query/school', []),
                     ('cpp-assist-expression/school', []),
                     *[('cpp-assist-query/school.'+field, []) for field in ['id','inspection_note','version']]]:
    name = 'v2-'+route.replace('/', '-')
    run(name+'-stamp', [sys.executable, root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py', 'stamp', '--input', consumer/'models'])
    run(name, ['cargo','teaql','--input', consumer/'models','--endpoint-prefix','https://api.teaql.io/latest/',route,*extra])

run('v2-markers-restore', [sys.executable,workspace/'tools/context_markers.py','--restore'])
run('v2-markers-check', [sys.executable,workspace/'tools/context_markers.py','--check'])
app = {str(p.relative_to(workspace)):digest(p) for p in sorted((workspace/'cpp_app_console').rglob('*')) if p.is_file()}
if app != json.loads((output/'app-before-regeneration.json').read_text()):
    raise RuntimeError('Application-owned files changed during library regeneration')
(output/'app-after-regeneration.json').write_text(json.dumps(app,indent=2)+'\n')
sdk = workspace/'cpp_lib_core/lib'
files = {str(p.relative_to(sdk)):digest(p) for p in sorted(sdk.rglob('*')) if p.is_file()}
old = json.loads((output/'baseline-sdk.json').read_text())['files']
changes = dict(added=sorted(set(files)-set(old)), removed=sorted(set(old)-set(files)),
               changed=sorted(k for k in files.keys() & old.keys() if files[k] != old[k]))
if not changes['changed']:
    raise RuntimeError('Expected a changed generated library')
(output/'regenerated-sdk.json').write_text(json.dumps(dict(status='PASS',files=files,changes=changes),indent=2)+'\n')
shutil.copyfile(model,output/'model-v2.xml')
print('MODEL_WORKFLOW_REGENERATION PASS',flush=True)
