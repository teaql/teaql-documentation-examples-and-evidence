import hashlib,json,os,shutil,subprocess
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage';work=root/'.alignment/cache/object-storage/workspace';records=[]
if shutil.disk_usage(root).free<4*1024**3:raise ValueError('Need 4 GiB free for owned native build')
shutil.copyfile(out/'provider-probe.cpp',work/'cpp_app_console/src/main.cpp')
shutil.copyfile(out/'file_store.hpp',work/'cpp_app_console/src/file_store.hpp')
def run(label,args):
 p=subprocess.run(args,cwd=work,text=True,capture_output=True,timeout=600)
 for suffix,text in [('stdout',p.stdout),('stderr',p.stderr)]:(out/(label+'.'+suffix)).write_text(text)
 records.append({'label':label,'args':args,'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(out/'build-commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if p.returncode:raise ValueError(label+' failed; preserve all compiler/configuration diagnostics')
run('conan-install',['conan','install','.', '-r','teaql','--build=never','-pr:h','profiles/linux-x86_64-clang23-debug','-pr:b','profiles/linux-x86_64-clang23-debug','-of','build/conan','--format=json'])
run('configure',['cmake','-S','.', '-B','build','-G','Ninja','-DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake','-DCMAKE_BUILD_TYPE=Debug','-DTEAQL_RUNTIME_MODE=release','-DTEAQL_RUNTIME_SOURCE='])
run('build',['cmake','--build','build','--parallel','2'])
run('ctest',['ctest','--test-dir','build','--output-on-failure','--no-tests=error'])
print('REAL_PROVIDER_BUILD_CTEST_COMPLETE; BUSINESS_NOT_YET_RUN')
