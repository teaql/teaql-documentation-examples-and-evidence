from pathlib import Path
import hashlib,json,os,signal,subprocess,sys
root=Path.cwd();output=root/'artifacts/cpp-alignment/runtime-extensions';model=root/'.alignment/cache/runtime-extensions/models';records=[]
for route in ['evaluate','cpp-assist-write/school','cpp-assist-query/school',*['cpp-assist-query/school.'+field for field in ['id','name','address','established_date','student_capacity','active','school_type','platform','version']]]:
 for name,args in [('stamp-'+route.replace('/','-'),[sys.executable,root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py','stamp','--input',model]),(route.replace('/','-'),['cargo','teaql','--input',model,'--endpoint-prefix','https://api.teaql.io/latest/',route])]:
  with (output/(name+'.stdout')).open('xb') as stdout,(output/(name+'.stderr')).open('xb') as stderr:
   child=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True)
   try:code=child.wait(timeout=180)
   except subprocess.TimeoutExpired:
    os.killpg(child.pid,signal.SIGTERM)
    try:child.wait(timeout=5)
    except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
    code=124
  records.append(dict(args=list(map(str,args)),exitCode=code,modelSha256=hashlib.sha256((model/'main.xml').read_bytes()).hexdigest()));(output/'model-assist-commands.json').write_text(json.dumps(records,indent=2)+'\n')
  if code:raise SystemExit(code)
 print(route,'PASS',flush=True)
