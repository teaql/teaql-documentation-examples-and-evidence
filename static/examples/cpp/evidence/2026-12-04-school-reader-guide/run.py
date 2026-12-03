from pathlib import Path
import hashlib,json,os,signal,subprocess,time
root=Path.cwd();out=root/'artifacts/cpp-alignment/school-reader-guide';consumer=root/'.alignment/cache/reader-school/school';workspace=consumer/'workspace';cache=root/'.alignment/cache/reader-school/conan-release';revision='2e5857fccb0b23b04b28b8e43e301ea0f60a40b1';commands=[]
env={**os.environ,'consumer':str(consumer),'CONAN_HOME':str(cache),'examples_root_url':f'https://raw.githubusercontent.com/teaql/teaql-documentation-examples-and-evidence/{revision}/static/examples','TEAQL_LOG_ENDPOINT':str(out/'runtime.log')};env['examples_url']=env['examples_root_url']+'/cpp'
def run(name,args,cwd=workspace):
 with (out/(name+'.stdout')).open('wb') as stdout,(out/(name+'.stderr')).open('wb') as stderr:
  process=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,cwd=cwd,env=env,start_new_session=True)
  try:code=process.wait(timeout=900)
  except subprocess.TimeoutExpired:
   os.killpg(process.pid,signal.SIGTERM)
   try:process.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(process.pid,signal.SIGKILL);process.wait()
   code=124
 commands.append({'name':name,'args':list(map(str,args)),'cwd':str(cwd),'exitCode':code});(out/'commands.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,code,flush=True)
 if code:raise SystemExit(code)
run('conan-metadata',['conan','install','.', '-r','teaql','--build=never','-pr:h','profiles/linux-x86_64-clang23-debug','-pr:b','profiles/linux-x86_64-clang23-debug','-of','build/conan','--format=json'])
run('literal-setup',['bash',out/'executed-setup-block.sh'],consumer)
binary=workspace/'build/cpp_app_console/teaql_school_oracle';database=consumer/'advanced-school.sqlite'
if database.exists():raise RuntimeError('Preserve existing advanced reader database')
run('seed',[binary,'seed',database]);run('query',[binary,'query',database]);run('independent-sql',['python3',consumer/'school-oracle-source/cpp/check_school_oracle.py',database,'query',consumer/'school-oracle-source/school/advanced/fixture.json'])
identity={'status':'PASS','scope':'Verbatim complete source-download/hash/build block plus seed/query and independent SQL from C++ advanced School guide','sourceSnapshot':revision,'commands':commands,'binarySha256':hashlib.sha256(binary.read_bytes()).hexdigest(),'setupBlockSha256':hashlib.sha256((out/'executed-setup-block.sh').read_bytes()).hexdigest(),'runtimeSelection':json.loads((workspace/'build/runtime_selection.json').read_text())};(out/'receipt.json').write_text(json.dumps(identity,indent=2)+'\n')
print('SCHOOL_CPP_ADVANCED_READER_OK',flush=True)
