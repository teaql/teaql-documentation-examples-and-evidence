import hashlib,json,os,subprocess
from pathlib import Path
root=Path.cwd();base=root/'artifacts/cpp-alignment/privacy-extended';out=base/'public-default-v2'
if out.exists():raise ValueError('Retain prior runs')
out.mkdir();binary=root/'.alignment/cache/privacy-extended/workspace/build/cpp_app_console/teaql_console';records=[]
def run(label,args,env):
 p=subprocess.run(args,cwd=out,env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=120)
 (out/(label+'.stdout')).write_text(p.stdout);(out/(label+'.stderr')).write_text(p.stderr)
 records.append({'label':label,'args':list(map(str,args)),'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(out/'commands.json').write_text(json.dumps(records,indent=2)+'\n');return p
p=run('cmake-version',['cmake','--version'],os.environ.copy())
p=run('starter-ctest',['ctest','--test-dir',str(binary.parent.parent),'--output-on-failure','--no-tests=error'],os.environ.copy())
if p.returncode:raise ValueError('Starter CTest failed')
env={k:v for k,v in os.environ.items() if not (k.startswith('TEAQL_LOG_') or k.startswith('TEAQL_SQL_DEBUG_') or k=='TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS')};env.update(TEAQL_LOG_FORMAT='json',TEAQL_LOG_ENDPOINT='stdout')
p=run('seed',[str(binary),str(out/'database.sqlite')],env)
receipt={'status':'PASS_INITIAL_PROBE' if p.returncode==0 else 'FAIL','nativeExitCode':p.returncode,'binarySha256':hashlib.sha256(binary.read_bytes()).hexdigest(),'sourceSha256':hashlib.sha256((base/'main.cpp').read_bytes()).hexdigest(),'environment':{'TEAQL_LOG_FORMAT':'json','TEAQL_LOG_ENDPOINT':'stdout','TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS':'unset'},'commands':records,'qualification':'Initial privacy probe only; full independent SQL/matrix still pending'}
(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(receipt['status'],p.returncode)
if p.returncode:print(p.stderr[-500:])
