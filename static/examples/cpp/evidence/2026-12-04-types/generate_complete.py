from pathlib import Path
import hashlib,json,os,subprocess,signal
root=Path.cwd();out=root/'artifacts/cpp-alignment/types';model=root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/types/complete-scalar/model.xml';workspace=root/'.alignment/cache/type-probe/complete/workspace';workspace.parent.mkdir(exist_ok=True)
if workspace.exists():raise RuntimeError('Generation requires a fresh consumer')
helper=root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py'
commands=[]
for name,args in [('complete-generation-provenance',['python3',str(helper),'stamp','--input',str(model)]),('complete-generation',['cargo-teaql','--input',str(model),'--endpoint-prefix','https://api.teaql.io/latest/','cpp-app-console','--output',str(workspace)])]:
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(args,stdout=stdout,stderr=stderr,start_new_session=True)
  try:code=child.wait(timeout=900)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 commands.append({'name':name,'args':args,'exitCode':code});(out/'commands-generation-complete.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,code,flush=True)
 if code:raise SystemExit(code)
print('Complete probe generated; native acceptance still pending')
