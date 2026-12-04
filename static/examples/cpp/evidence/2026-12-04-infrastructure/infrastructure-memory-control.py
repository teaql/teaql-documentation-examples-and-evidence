from pathlib import Path
import json,os,signal,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/infrastructure';binary=root/'.alignment/cache/native-runner/school/workspace/build/cpp_app_console/teaql_infrastructure_seed';records=[]
for name,mode,expected in [('sqlite-memory-seed','seed',0),('sqlite-memory-fresh-readback','readback',1)]:
 args=[str(binary),mode,':memory:']
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  p=subprocess.Popen(args,stdout=stdout,stderr=stderr,start_new_session=True,env={**os.environ,'TEAQL_LOG_ENDPOINT':'stderr','TEAQL_LOG_FORMAT':'json'})
  try:code=p.wait(timeout=120)
  except subprocess.TimeoutExpired:
   os.killpg(p.pid,signal.SIGTERM)
   try:p.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
   code=124
 records.append(dict(name=name,args=args,exitCode=code,expectedExit=expected));(out/'sqlite-memory-controls.json').write_text(json.dumps(records,indent=2)+'\n')
 if code!=expected:raise RuntimeError((name,code))
 print(name,'EXPECTED_EXIT',code,flush=True)
