from pathlib import Path
import hashlib,json,os,signal,sqlite3,subprocess,sys
root=Path.cwd();out=root/'artifacts/cpp-alignment/runtime-extensions'/sys.argv[1];out.mkdir();database=out/'extensions.sqlite';binary=root/'.alignment/cache/native-runner/school/workspace/build/cpp_app_console/teaql_runtime_extensions';records=[]
if database.exists():raise RuntimeError('Fresh DB required')
def snapshot(path):
 if not path.exists():return None
 with sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True) as db:
  db.row_factory=sqlite3.Row
  names=[r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
  return {name:[dict(r) for r in db.execute('SELECT * FROM "'+name+'" ORDER BY 1')] for name in names}
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for phase in ['seed','restart','read']:
 before=snapshot(database);before_hash=h(database) if database.exists() else None
 with (out/(phase+'-1.stdout')).open('xb') as stdout,(out/(phase+'-1.stderr')).open('xb') as stderr:
  child=subprocess.Popen([str(binary),phase,str(database)],stdout=stdout,stderr=stderr,start_new_session=True,env={**os.environ,'TEAQL_LOG_FORMAT':'json','TEAQL_LOG_ENDPOINT':'stdout'})
  try:code=child.wait(timeout=120)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 after=snapshot(database);(out/(phase+'-1-sql.json')).write_text(json.dumps(after,indent=2)+'\n')
 records.append(dict(phase=phase,args=[str(binary),phase,str(database)],exitCode=code,binarySha256=h(binary),beforeSha256=before_hash,afterSha256=h(database)))
 (out/'native-1.json').write_text(json.dumps(records,indent=2)+'\n')
 print(phase,code,flush=True)
 if code:raise SystemExit(code)
