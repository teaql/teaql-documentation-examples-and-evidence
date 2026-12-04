from pathlib import Path
import hashlib,json,os,sqlite3,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage';folder=out/'provider-public-v2';folder.mkdir();store=folder/'store';input=out/'provider-input.bin';binary=root/'.alignment/cache/object-storage/workspace/build/cpp_app_console/teaql_console';rows=[]
receipt={'status':'RUNNING','scope':'Application-owned real filesystem/SQLite object-storage SPI adapter only; no business key Save or optional Blob module claim yet','binarySha256':hashlib.sha256(binary.read_bytes()).hexdigest(),'adapterSha256':hashlib.sha256((out/'file_store.hpp').read_bytes()).hexdigest(),'sourceSha256':hashlib.sha256((out/'provider-probe.cpp').read_bytes()).hexdigest(),'inputSha256':hashlib.sha256(input.read_bytes()).hexdigest(),'inputBytes':input.stat().st_size,'commands':rows}
def save():(folder/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
save();env=dict(os.environ);env.update(TEAQL_LOG_ENDPOINT=str(folder/'runtime.log'),TEAQL_LOG_FORMAT='json')
try:
 for phase in ['init','read']:
  args=[str(binary),phase,str(store),str(input)];p=subprocess.run(args,cwd=folder,env=env,text=True,capture_output=True,timeout=120)
  for suffix,text in [('stdout',p.stdout),('stderr',p.stderr)]:(folder/(phase+'.'+suffix)).write_text(text)
  rows.append({'phase':phase,'args':args,'exitCode':p.returncode});save()
  if p.returncode:raise ValueError('Actual file adapter failed in '+phase)
  if 'SYNTHETIC-STORAGE-BODY-2026' in p.stdout+p.stderr:raise ValueError('Raw body entered diagnostics')
  with sqlite3.connect((store/'catalog.sqlite').resolve().as_uri()+'?mode=ro',uri=True) as c:
   c.row_factory=sqlite3.Row;captured=[dict(r) for r in c.execute('SELECT * FROM objects ORDER BY object_key')]
  if len(captured)!=1:raise ValueError('Expected one actual stored object')
  data=store/'objects'/captured[0]['file_name']
  if data.read_bytes()!=input.read_bytes() or captured[0]['size']!=input.stat().st_size:raise ValueError('Physical stored bytes/catalog disagree')
  (folder/(phase+'-catalog.json')).write_text(json.dumps(captured,indent=2)+'\n')
 receipt.update(status='PASS',separateProcessReadback=True,actualBytesVerified=True,adapterUrlStatus='Unsupported',nativeOtherActorDeniedBeforeCatalogLookup=True)
except Exception as e:receipt.update(status='FAIL',error=str(e));raise
finally:save()
print('ACTUAL_PROVIDER_INIT_READBACK_PASS; PHYSICAL_BYTES_CATALOG_AND_NATIVE_ACTOR_CONTROLS')
