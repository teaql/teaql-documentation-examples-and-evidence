from pathlib import Path
import hashlib,json,os,signal,subprocess,sys
root=Path.cwd();out=root/'artifacts/cpp-alignment/types';attempt=sys.argv[1];phase=sys.argv[2];database=out/(attempt+'.sqlite');build_name=sys.argv[3] if len(sys.argv)>3 else 'build'
if build_name not in {'build','build-source-candidate'}:raise ValueError('Unknown owned build selection')
binary=root/'.alignment/cache/type-probe/complete/workspace'/build_name/'cpp_app_console/teaql_scalar_types';fixture=root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/types/fixture.json'
if phase in {'seed','scalars-seed'} and database.exists():raise ValueError('Preserve existing database')
name=attempt+'-'+phase
args=[str(binary),phase,str(fixture),str(database)]
with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
 child=subprocess.Popen(args,stdout=stdout,stderr=stderr,env={**os.environ,'TEAQL_LOG_ENDPOINT':str(out/(name+'.runtime.log'))},start_new_session=True)
 try:code=child.wait(timeout=120)
 except subprocess.TimeoutExpired:
  os.killpg(child.pid,signal.SIGTERM)
  try:child.wait(timeout=5)
  except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
  code=124
(out/(name+'.execution.json')).write_text(json.dumps({'args':args,'exitCode':code,'binarySha256':hashlib.sha256(binary.read_bytes()).hexdigest(),'runtimeSelection':json.loads((binary.parents[1]/'runtime_selection.json').read_text())},indent=2)+'\n');print(name,code);raise SystemExit(code)
