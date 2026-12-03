from pathlib import Path
import hashlib,json,os,re,signal,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/lifecycle-schema-readers';consumer=root/'.alignment/cache/reader-school/school';workspace=consumer/'workspace';commands=[]
env={**os.environ,'consumer':str(consumer),'CONAN_HOME':str(root/'.alignment/cache/reader-school/conan-release'),'TEAQL_LOG_ENDPOINT':str(out/'runtime.log')}
def run(name,args):
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,env=env,cwd=consumer,start_new_session=True)
  try:code=child.wait(timeout=900)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 commands.append({'name':name,'args':list(map(str,args)),'exitCode':code});(out/'commands.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,code,flush=True)
 if code:raise SystemExit(code)
checker=consumer/'check_database.py'
run('sql-before',['python3',checker,'--model','school','--database',consumer/'business.sqlite','--fixtures',consumer/'fixtures'])
for guide in ['lifetimes','schema-and-bootstrap']:
 text=(root/f'docs/languages/cpp/advanced/{guide}.md').read_text();blocks=re.findall(r'```bash\n(.*?)\n```',text,re.S)
 for index,block in enumerate(blocks):
  script=out/f'{guide}-{index}.sh';script.write_text(block+'\n');run(f'{guide}-{index}',['bash','-euo','pipefail',script])
run('sql-after',['python3','-O',checker,'--model','school','--database',consumer/'business.sqlite','--fixtures',consumer/'fixtures'])
if (out/'sql-before.stdout').read_bytes()!=(out/'sql-after.stdout').read_bytes():raise RuntimeError('Business snapshot changed')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
receipt={'status':'PASS','runtimeCommit':'d0730d124d4f3a0970e137df7eea25c63730c033','sourceSnapshot':'adba794bab68ceead714da360ca4243ddc0a3012','scope':'Both complete guide setup/run blocks executed verbatim in independent public-package School consumer; before/after readonly business SQL snapshots identical','commands':commands,'runtimeSelection':json.loads((workspace/'build/runtime_selection.json').read_text()),'binaryHashes':{n:sha(workspace/'build/cpp_app_console'/n) for n in ['teaql_school_lifetimes','teaql_school_native_resource','teaql_school_schema_startup']},'guideBlockHashes':{p.name:sha(p) for p in out.glob('*.sh')}}
(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print('SCHOOL_CPP_LIFECYCLE_SCHEMA_READERS_OK')
