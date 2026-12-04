from pathlib import Path
import hashlib,json,shutil,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage';work=root/'.alignment/cache/object-storage/workspace';records=[]
for source,destination in [('lifetime-controls.cpp','main.cpp'),('file_store.hpp','file_store.hpp')]:shutil.copyfile(out/source,work/'cpp_app_console/src'/destination)
for label,args in [('lifetime-controls-v1-build',['cmake','--build','build','--parallel','2']),('lifetime-controls-v1-ctest',['ctest','--test-dir','build','--output-on-failure','--no-tests=error'])]:
 p=subprocess.run(args,cwd=work,text=True,capture_output=True,timeout=600)
 for suffix,text in [('stdout',p.stdout),('stderr',p.stderr)]:(out/(label+'.'+suffix)).write_text(text)
 records.append({'label':label,'args':args,'exitCode':p.returncode,'sourceSha256':hashlib.sha256((out/'lifetime-controls.cpp').read_bytes()).hexdigest(),'adapterSha256':hashlib.sha256((out/'file_store.hpp').read_bytes()).hexdigest()});(out/'lifetime-controls-v1-build-commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if p.returncode:raise ValueError(label+' failed; keep all diagnostics')
print('BUSINESS_V6_BUILD_CTEST_PASS; NATIVE_IO_NOT_YET_RUN')
