from pathlib import Path
import hashlib,json,os,signal,subprocess,sys,time,shutil
root=Path.cwd();work=root/'.alignment/cache/infrastructure';work.mkdir();models=work/'models';models.mkdir();out=root/'artifacts/cpp-alignment/infrastructure';out.mkdir();records=[]
with (root/'.alignment/cleanup-registry.jsonl').open('a') as f:f.write(json.dumps(dict(created=time.time(),scope=str(work),kind='School optional infrastructure boundaries',cleanup='Use existing compatible original School build, retain models/source/DB/SQL/failures/expected; join/reap children and reclaim only newly generated archive or ephemeral outputs'))+'\n')
shutil.copyfile(root/'static/examples/cpp/school/model.xml',models/'main.xml')
for route in ['evaluate','cpp-assist-query/school',*['cpp-assist-query/school.'+field for field in ['id','platform','active']]]:
 for name,args in [('stamp-'+route.replace('/','-'),[sys.executable,root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py','stamp','--input',models]),(route.replace('/','-'),['cargo','teaql','--input',models,'--endpoint-prefix','https://api.teaql.io/latest/',route])]:
  with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
   p=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True)
   try:code=p.wait(timeout=180)
   except subprocess.TimeoutExpired:
    os.killpg(p.pid,signal.SIGTERM)
    try:p.wait(timeout=5)
    except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
    code=124
  records.append(dict(args=list(map(str,args)),exitCode=code,modelSha256=hashlib.sha256((models/'main.xml').read_bytes()).hexdigest()));(out/'model-assist-commands.json').write_text(json.dumps(records,indent=2)+'\n')
  if code:raise SystemExit(code)
 print(route,'PASS',flush=True)
