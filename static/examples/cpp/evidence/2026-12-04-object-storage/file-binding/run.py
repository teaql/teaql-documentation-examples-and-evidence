from pathlib import Path
import hashlib,json,os,sqlite3,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage-file-model';folder=out/'public-v1';folder.mkdir();binary=root/'.alignment/cache/object-storage-file-model/workspace/build/cpp_app_console/teaql_console';db=folder/'business.sqlite';rows=[];receipt={'status':'RUNNING','binarySha256':hashlib.sha256(binary.read_bytes()).hexdigest(),'sourceSha256':hashlib.sha256((out/'main.cpp').read_bytes()).hexdigest(),'commands':rows}
def save():(folder/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
save();env=dict(os.environ);env.update(TEAQL_LOG_ENDPOINT=str(folder/'runtime.log'),TEAQL_LOG_FORMAT='json')
try:
 for phase in ['seed','read']:
  before=hashlib.sha256(db.read_bytes()).hexdigest() if db.exists() else None
  args=[str(binary),phase,str(db)];p=subprocess.run(args,cwd=folder,env=env,text=True,capture_output=True,timeout=120)
  (folder/(phase+'.stdout')).write_text(p.stdout);(folder/(phase+'.stderr')).write_text(p.stderr);rows.append({'args':args,'exitCode':p.returncode});save()
  if p.returncode:raise ValueError('Native field binding failed: '+phase)
  if phase=='read' and before!=hashlib.sha256(db.read_bytes()).hexdigest():raise ValueError('Read changed business DB bytes')
  with sqlite3.connect(db.resolve().as_uri()+'?mode=ro',uri=True) as c:
   c.row_factory=sqlite3.Row;tables=[r['name'] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
   captured={t:{'schema':[dict(r) for r in c.execute('PRAGMA table_info('+t+')')],'rows':[dict(r) for r in c.execute('SELECT * FROM '+t+' ORDER BY 1')]} for t in tables}
  (folder/(phase+'-all-columns.json')).write_text(json.dumps(captured,indent=2)+'\n')
 receipt.update(status='PASS',readbackDatabaseBytesUnchanged=True)
except Exception as e:receipt.update(status='FAIL',error=str(e));raise
finally:save()
print('REAL_FILE_MODEL_SEED_READBACK_PASS; STRING_CARRIERS_AND_ABSENT_DEFAULT_PROVIDER_ONLY')
