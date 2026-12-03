from pathlib import Path
import json,os,signal,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/types';model=root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/types/complete-scalar/model.xml';helper=root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py';commands=[]
def run(name,args):
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,cwd=root,start_new_session=True)
  try:code=child.wait(timeout=900)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 commands.append({'name':name,'args':list(map(str,args)),'exitCode':code});(out/'commands-initial.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,code,flush=True)
 if code:raise SystemExit(code)
run('client',['cargo-teaql','--version'])
run('complete-provenance',['python3',helper,'stamp','--input',model])
run('complete-evaluation',['cargo-teaql','--input',model,'--endpoint-prefix','https://api.teaql.io/latest/','evaluate'])
run('generator-version',['cargo-teaql','--endpoint-prefix','https://api.teaql.io/latest/','version'])
