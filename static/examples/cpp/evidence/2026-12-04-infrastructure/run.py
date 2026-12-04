from pathlib import Path
import hashlib,json,os,signal,subprocess,sys
root=Path.cwd();out=root/'artifacts/cpp-alignment/infrastructure';work=root/'.alignment/cache/infrastructure';build=root/'.alignment/cache/native-runner/school/workspace/build';db=work/'infrastructure.sqlite';records=[]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(name,args):
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  p=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True,env={**os.environ,'TEAQL_LOG_ENDPOINT':'stderr','TEAQL_LOG_FORMAT':'json'})
  try:code=p.wait(timeout=120)
  except subprocess.TimeoutExpired:
   os.killpg(p.pid,signal.SIGTERM)
   try:p.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
   code=124
 records.append(dict(name=name,args=list(map(str,args)),exitCode=code,stdoutSha256=sha(out/(name+'.stdout')),stderrSha256=sha(out/(name+'.stderr'))));(out/'commands.json').write_text(json.dumps(records,indent=2)+'\n')
 print(name,code,flush=True)
 if code:raise SystemExit(code)
if db.exists():raise RuntimeError('Fresh task-owned database required')
run('seed',[build/'cpp_app_console/teaql_infrastructure_seed','seed',db])
args=[root/'static/examples/cpp/check_database.py','--model','school','--database',db,'--fixtures',root/'static/examples']
for optimize in [False,True]:run('baseline-sql-'+str(optimize),[sys.executable,*(['-O'] if optimize else []),*args])
baseline=sha(db)
for phase in ['observe','restart']:
 run(phase,[build/'cpp_app_console/teaql_infrastructure',db])
 if sha(db)!=baseline:raise RuntimeError('Read-only infrastructure probe changed DB bytes')
 for optimize in [False,True]:run(phase+'-sql-'+str(optimize),[sys.executable,*(['-O'] if optimize else []),*args,'--compare',out/'baseline-sql-False.stdout'])
for optimize in [False,True]:run('old-corruption-'+str(optimize),[sys.executable,*(['-O'] if optimize else []),root/'static/examples/cpp/test_checker.py','--model','school','--database',db,'--fixtures',root/'static/examples'])
receipt=dict(status='PASS',commands=records,beforeSha256=baseline,afterSha256=sha(db),sourceSha256=sha(out/'main.cpp'),binaries={name:sha(build/'cpp_app_console'/name) for name in ['teaql_infrastructure','teaql_infrastructure_seed']},runtimeSelection=json.loads((build/'runtime_selection.json').read_text()),sdk=json.loads((out/'sdk-unchanged.json').read_text()),pythonVersion=sys.version.split()[0])
(out/'receipt-v1.json').write_text(json.dumps(receipt,indent=2)+'\n');print('INFRASTRUCTURE_RELEASE_BOUNDARIES PASS',flush=True)
