from pathlib import Path
import hashlib,json,os,signal,subprocess,sys,time
root=Path.cwd();consumer=root/'.alignment/cache/model-workflow/consumer';out=root/'artifacts/cpp-alignment/model-workflow';records=[]
with (root/'.alignment/cleanup-registry.jsonl').open('a') as file:file.write(json.dumps(dict(created=time.time(),scope=str(consumer),kind='model regeneration consumer',cleanup='Retain model revisions, app, generated source fixtures, DB/baselines/diagnostics; join/reap commands, save identities and remove only build/transport outputs after acceptance'))+'\n')
def run(name,args):
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True)
  try:code=child.wait(timeout=180)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 records.append(dict(name=name,args=list(map(str,args)),exitCode=code,modelSha256=hashlib.sha256((consumer/'models/main.xml').read_bytes()).hexdigest()));(out/'setup-commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if code:raise SystemExit(code)
 print(name,'PASS',flush=True)
for name,args in [('baseline-evaluate',['evaluate']),('baseline-generate',['cpp-app-console','--output',consumer/'workspace'])]:
 run(name+'-stamp',[sys.executable,root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py','stamp','--input',consumer/'models'])
 run(name,['cargo','teaql','--input',consumer/'models','--endpoint-prefix','https://api.teaql.io/latest/',*args])
run('baseline-markers',[sys.executable,consumer/'workspace/tools/context_markers.py','--check'])
sdk=consumer/'workspace/cpp_lib_core/lib';actual={str(p.relative_to(sdk)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(sdk.rglob('*')) if p.is_file()};expected=json.loads((root/'static/examples/cpp/evidence/2026-12-04-schema-startup/sdk-unchanged.json').read_text())['files']
if actual!=expected:raise RuntimeError('Baseline public SDK differs')
(out/'baseline-sdk.json').write_text(json.dumps(dict(status='PASS',files=actual),indent=2)+'\n')
