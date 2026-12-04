from pathlib import Path
import os,subprocess,sys,json
root=Path.cwd();model=root/'.alignment/cache/infrastructure/models';out=root/'artifacts/cpp-alignment/infrastructure';records=[]
for name,args in [('name-assist-stamp',[sys.executable,root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py','stamp','--input',model]),('name-assist',['cargo','teaql','--input',model,'--endpoint-prefix','https://api.teaql.io/latest/','cpp-assist-query/school.name'])]:
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  result=subprocess.run(list(map(str,args)),stdout=stdout,stderr=stderr,timeout=180)
 records.append(dict(args=list(map(str,args)),exitCode=result.returncode));(out/'name-assist-commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if result.returncode:raise SystemExit(result.returncode)
print('Name field Assist PASS')
