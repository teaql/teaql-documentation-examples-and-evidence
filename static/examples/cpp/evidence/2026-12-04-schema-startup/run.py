from pathlib import Path
import hashlib,json,os,signal,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/schema-startup';workspace=root/'.alignment/cache/native-runner/school/workspace';binary=workspace/'build/cpp_app_console/teaql_school_schema_startup';commands=[]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for mode in ['missing','non-unicode','empty','memory','uri-hint','explicit','phases','nul','blocked-parent']:
 target=out/(mode+'.sqlite')
 if target.exists():raise RuntimeError('Preserve existing probe path: '+str(target))
 args=[str(binary),mode,str(target)];env={**os.environ,'TEAQL_LOG_ENDPOINT':str(out/(mode+'.runtime.log'))}
 with (out/(mode+'.stdout')).open('xb') as stdout,(out/(mode+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(args,stdout=stdout,stderr=stderr,env=env,cwd=workspace,start_new_session=True)
  try:code=child.wait(timeout=60)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 commands.append({'mode':mode,'args':args,'exitCode':code});(out/'commands.json').write_text(json.dumps(commands,indent=2)+'\n');print(mode,code,flush=True)
 if code:raise SystemExit(code)
receipt={'status':'PASS','scope':'Nine real public-package SQLite startup/configuration modes; independent read-only modeled-table count in application','runtimeCommit':'d0730d124d4f3a0970e137df7eea25c63730c033','runtimeSelection':json.loads((workspace/'build/runtime_selection.json').read_text()),'commands':commands,'binarySha256':sha(binary),'sourceHashes':{f'school/{n}':sha(root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/school'/n) for n in ['schema_startup.cpp','schema_startup.cmake']},'retainedFailures':['build-1.log'],'databasesRetained':True}
(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print('SCHOOL_CPP_SCHEMA_STARTUP_SUITE_OK')
