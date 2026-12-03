from pathlib import Path
import hashlib,json,os,re,shutil,signal,subprocess,sys
root=Path.cwd();out=root/'artifacts/cpp-alignment/packaging'/sys.argv[1];out.mkdir();prefix=root/'.alignment/scratch/cpp-school-bundle';binary=prefix/'bin/teaql_console';database=out/'school.sqlite';commands=[]
if database.exists():raise RuntimeError('Preserve existing package test database')
shutil.copy2(root/'artifacts/cpp-alignment/reader-school-verify/school.sqlite',database)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
manifest=json.loads((prefix/'bundle-manifest.json').read_text())
for name,record in manifest['files'].items():
 p=prefix/name
 if sha(p)!=record['sha256'] or p.stat().st_size!=record['bytes']:raise ValueError('Installed bundle differs: '+name)
def run(name,args,env=None):
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,cwd=out,env=env,start_new_session=True)
  try:code=child.wait(timeout=120)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 commands.append({'name':name,'args':list(map(str,args)),'exitCode':code,'environment':'minimal PATH and explicit local log sink only' if env is not None else 'task toolchain for checker/ELF inspector'});(out/'commands.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,code,flush=True)
 if code:raise SystemExit(code)
checker=root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/check_database.py';fixtures=root/'.alignment/cache/reader-school/school/fixtures';python=shutil.which('python3')
run('sql-before',[python,checker,'--model','school','--database',database,'--fixtures',fixtures])
minimal={'PATH':'/usr/bin:/bin','TEAQL_LOG_ENDPOINT':str(out/'runtime.log')}
run('dependencies',['/usr/bin/ldd',binary],minimal)
text=(out/'dependencies.stdout').read_text()
for name in ['libstdc++.so.6','libgcc_s.so.1']:
 match=re.search(re.escape(name)+r' => (\S+)',text)
 if not match or Path(match.group(1)).resolve()!=(prefix/'lib'/name).resolve():raise ValueError('Compiler runtime not from bundle: '+name)
run('dynamic-elf',[root/'.alignment/workspaces/teaql-cpp/.tools/toolchains/llvm-23.1.3/bin/llvm-readelf','--dynamic',binary])
elf=(out/'dynamic-elf.stdout').read_text()
if '$ORIGIN/../lib' not in elf or str(root) in elf:raise ValueError('Installed binary retained build-tree runpath')
run('readback',[binary,'readback',database],minimal)
run('sql-after',[python,'-O',checker,'--model','school','--database',database,'--fixtures',fixtures])
if (out/'sql-before.stdout').read_bytes()!=(out/'sql-after.stdout').read_bytes():raise ValueError('Readback changed physical data')
shutil.copyfile(prefix/'bundle-manifest.json',out/'bundle-manifest.json')
receipt={'status':'PASS','scope':'Installed public-package School console; actual bundled GCC C++/unwind runtime paths and relative RUNPATH verified; minimal environment readback plus independent ordinary/-O SQL snapshots identical; same Linux host only','runtimeCommit':'d0730d124d4f3a0970e137df7eea25c63730c033','commands':commands,'installedBinarySha256':sha(binary),'sourceSha256':sha(root/'static/examples/cpp/school/main.cpp'),'sourceHashes':{f'packaging/{name}':sha(root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/packaging'/name) for name in ['install-console.cmake','bundle-runtime.py']},'runtimeSelection':manifest['runtimeSelection'],'packages':manifest['packages'],'limits':['Host glibc/libm/dynamic loader remain required; no other OS/distribution/ABI tested','No generated endpoint/exporter/cloud service is installed','Application bundle, not a runtime package release or a website deployment']}
(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print('SCHOOL_CPP_INSTALLED_BUNDLE_OK')
