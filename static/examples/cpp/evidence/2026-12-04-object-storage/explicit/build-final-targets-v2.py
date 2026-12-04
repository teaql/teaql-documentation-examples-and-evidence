from pathlib import Path
import hashlib,json,shutil,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage';work=root/'.alignment/cache/object-storage/workspace';records=[]
for name in ['main.cpp','file_store.hpp','provider-controls.cpp','lifetime-controls.cpp']:shutil.copyfile(out/'reader-source'/name,work/'cpp_app_console/src'/name)
for label,args in [('final-targets-v2-build',['cmake','--build','build','--parallel','2']),('final-targets-v2-ctest',['ctest','--test-dir','build','--output-on-failure','--no-tests=error'])]:
 p=subprocess.run(args,cwd=work,text=True,capture_output=True,timeout=600)
 for suffix,text in [('stdout',p.stdout),('stderr',p.stderr)]:(out/(label+'.'+suffix)).write_text(text)
 records.append({'label':label,'args':args,'exitCode':p.returncode,'sourceSha256':hashlib.sha256((out/'main.cpp').read_bytes()).hexdigest(),'adapterSha256':hashlib.sha256((out/'file_store.hpp').read_bytes()).hexdigest()});(out/'final-targets-v2-build-commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if p.returncode:raise ValueError(label+' failed; keep all diagnostics')
print('FINAL_THREE_TARGETS_BUILD_CTEST_PASS; FULL_NATIVE_MATRIX_NOT_YET_RUN')
