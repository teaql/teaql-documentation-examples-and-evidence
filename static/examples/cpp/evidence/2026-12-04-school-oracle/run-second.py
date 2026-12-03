import json,os,subprocess,time,signal,hashlib
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/school-oracle';binary=root/'.alignment/cache/native-runner/school/workspace/build/cpp_app_console/teaql_school_oracle';db=out/'advanced-2.sqlite'
if db.exists():raise RuntimeError('Refuse to overwrite retained oracle database')
commands=[]
def run(name,args):
 started=time.time()
 with (out/(name+'.stdout')).open('wb') as stdout,(out/(name+'.stderr')).open('wb') as stderr:
  process=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True,env={**os.environ,'TEAQL_LOG_ENDPOINT':str(out/(name+'.runtime.log'))})
  try:code=process.wait(timeout=60)
  except subprocess.TimeoutExpired:
   os.killpg(process.pid,signal.SIGTERM)
   try:process.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(process.pid,signal.SIGKILL);process.wait()
   code=124
 command={'name':name,'args':list(map(str,args)),'exitCode':code,'elapsedSeconds':round(time.time()-started,3)};commands.append(command);(out/'commands-second.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,code,flush=True)
 return code
for phase in ['bootstrap','seed','query','pagination','update','read-update','delete','read-delete']:
 code=run('run-2-'+phase,[binary,phase,db])
 if code:break
 if True:
  code=run('sql-2-'+phase,['python3',root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/check_school_oracle.py',db,phase,root/'static/examples/school/advanced/fixture.json'])
  if code:break
identity={'binarySha256':hashlib.sha256(binary.read_bytes()).hexdigest(),'sourceSha256':hashlib.sha256((root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/school/oracle.cpp').read_bytes()).hexdigest(),'database':str(db),'commands':commands}
(out/'second-execution.json').write_text(json.dumps(identity,indent=2)+'\n')
if code:raise SystemExit(code)
