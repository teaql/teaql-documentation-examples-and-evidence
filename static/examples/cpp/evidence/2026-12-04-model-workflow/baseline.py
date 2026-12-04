from pathlib import Path
import hashlib,json,os,shutil,signal,sqlite3,subprocess,sys
root=Path.cwd();consumer=root/'.alignment/cache/model-workflow/consumer';workspace=consumer/'workspace';out=root/'artifacts/cpp-alignment/model-workflow';records=[]
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def run(name,args,cwd=root,timeout=600):
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True,cwd=cwd)
  try:code=child.wait(timeout=timeout)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 records.append(dict(name=name,args=list(map(str,args)),exitCode=code,stdoutSha256=h(out/(name+'.stdout')),stderrSha256=h(out/(name+'.stderr'))));(out/'baseline-commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if code:raise SystemExit(code)
 print(name,'PASS',flush=True)
run('baseline-conan',['conan','install',workspace,'-r','teaql','--build=never','-pr:h',workspace/'profiles/linux-x86_64-clang23-debug','-pr:b',workspace/'profiles/linux-x86_64-clang23-debug','-of',workspace/'build/conan','--format=json'])
source=workspace/'cpp_app_console/src/school_fixture.cpp';shutil.copyfile(root/'static/examples/cpp/school/main.cpp',source)
with (workspace/'cpp_app_console/CMakeLists.txt').open('a') as file:file.write('\nadd_executable(teaql_school_fixture src/school_fixture.cpp)\ntarget_link_libraries(teaql_school_fixture PRIVATE school_management_service)\n')
run('baseline-configure',['cmake','-S',workspace,'-B',workspace/'build','-G','Ninja','-DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake','-DCMAKE_BUILD_TYPE=Debug','-DTEAQL_RUNTIME_MODE=release','-DTEAQL_RUNTIME_SOURCE='])
run('baseline-build',['cmake','--build',workspace/'build','--parallel','2'],timeout=900)
run('baseline-ctest',['ctest','--test-dir',workspace/'build','--output-on-failure','--no-tests=error'])
binary=workspace/'build/cpp_app_console/teaql_school_fixture';database=consumer/'school.sqlite'
if database.exists():raise RuntimeError('Fresh baseline DB required')
run('baseline-seed',[binary,'seed',database])
for optimize in [False,True]:run('baseline-sql-'+str(optimize),[sys.executable,*(['-O'] if optimize else []),root/'static/examples/cpp/check_database.py','--model','school','--database',database,'--fixtures',root/'static/examples'])
with sqlite3.connect(database.resolve().as_uri()+'?mode=ro',uri=True) as db:
 db.row_factory=sqlite3.Row
 tables={name:[dict(r) for r in db.execute('SELECT * FROM "'+name+'" ORDER BY 1')] for (name,) in db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")}
(out/'baseline-all-columns.json').write_text(json.dumps(tables,indent=2)+'\n')
shutil.copytree(workspace/'cpp_lib_core/lib',consumer/'baseline-sdk')
app={str(p.relative_to(workspace)):h(p) for p in sorted((workspace/'cpp_app_console').rglob('*')) if p.is_file()}
(out/'app-before-regeneration.json').write_text(json.dumps(app,indent=2)+'\n')
shutil.copyfile(consumer/'models/main.xml',out/'model-v1.xml')
receipt=dict(status='PASS',commands=records,binarySha256=h(binary),databaseSha256=h(database),runtimeSelection=json.loads((workspace/'build/runtime_selection.json').read_text()),appFiles=app,sdk=json.loads((out/'baseline-sdk.json').read_text()))
(out/'baseline-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print('MODEL_WORKFLOW_BASELINE PASS')
