from pathlib import Path
import hashlib,json,os,sqlite3,subprocess,shutil
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage';folder=out/'business-public-v7';folder.mkdir();store=folder/'store';database=folder/'business.sqlite';inputs=out/'inputs';binary=root/'.alignment/cache/object-storage/workspace/build/cpp_app_console/teaql_console';records=[]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
receipt={'status':'RUNNING','scope':'Complete School derivative with explicit optional string keys and application-owned real file/SQLite provider; not an optional Blob module/HTTP/cloud proof','binarySha256':sha(binary),'sourceSha256':sha(out/'main.cpp'),'adapterSha256':sha(out/'file_store.hpp'),'commands':records}
def save():(folder/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
def capture(label):
 data={}
 for name,file in [('business',database),('storage',store/'catalog.sqlite')]:
  if not file.is_file():continue
  with sqlite3.connect(file.resolve().as_uri()+'?mode=ro',uri=True) as c:
   c.row_factory=sqlite3.Row;names=[r[0] for r in c.execute("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name")]
   data[name]={'databaseSha256':sha(file),'tables':{t:{'schema':[dict(r) for r in c.execute('PRAGMA table_info("'+t+'")')],'rows':[dict(r) for r in c.execute('SELECT * FROM "'+t+'" ORDER BY 1')]} for t in names}}
 data['files']={p.name:{'bytes':p.stat().st_size,'sha256':sha(p)} for p in sorted((store/'objects').glob('*')) if p.is_file()} if (store/'objects').exists() else {}
 (folder/(label+'-all-columns.json')).write_text(json.dumps(data,indent=2)+'\n');return data
env=dict(os.environ);env.update(TEAQL_LOG_FORMAT='json',TEAQL_LOG_ENDPOINT=str(folder/'runtime.log'))
save()
try:
 for phase in ['seed','read-seed','replace','read-replace','clear','read-clear','audit-failure','read-audit-failure','cleanup-old','read-cleanup-old']:
  before=capture('before-'+phase) if database.exists() else None
  args=[str(binary),phase,str(database),str(store),str(inputs)];p=subprocess.run(args,cwd=folder,env=env,text=True,capture_output=True,timeout=120)
  for suffix,text in [('stdout',p.stdout),('stderr',p.stderr)]:(folder/(phase+'.'+suffix)).write_text(text)
  records.append({'phase':phase,'args':args,'exitCode':p.returncode,'stdoutSha256':sha(folder/(phase+'.stdout')),'stderrSha256':sha(folder/(phase+'.stderr'))});save()
  after=capture(phase)
  if p.returncode:raise ValueError('Actual School/file workflow failed: '+phase)
  if phase.startswith('read-') and after!=before:raise ValueError('Readback changed business/catalog bytes or physical data')
  # Retain each committed stage as a DB, not just a current compatibility claim.
  if not phase.startswith('read-'):
   for name,file in [('business',database),('storage',store/'catalog.sqlite')]:
    with sqlite3.connect(file.resolve().as_uri()+'?mode=ro',uri=True) as src,sqlite3.connect(folder/(phase+'-'+name+'.sqlite')) as dst:src.backup(dst)
   shutil.copytree(store/'objects',folder/(phase+'-objects'))
  print(phase,'PASS',flush=True)
 receipt.update(status='PASS',nativeCommands=len(records),separateProcessReadbacks=5)
except Exception as e:receipt.update(status='FAIL',error=str(e));raise
finally:save()
print('SCHOOL_REAL_ATTACHMENT_WORKFLOW_PASS_10_PHASES; INDEPENDENT_ORACLES_STILL_REQUIRED')
