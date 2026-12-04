from pathlib import Path
import hashlib,json,os,re,sqlite3,subprocess,time
site=Path.cwd();out=site/'artifacts/cpp-alignment/secure-document/recovery-v1';out.mkdir();private=site/'.alignment/private/secure-document/recovery-v1';private.mkdir(mode=0o700);database=private/'business.sqlite';binary=site/'.alignment/cache/secure-document/workspace/build/cpp_app_console/teaql_console';source=site/'artifacts/cpp-alignment/secure-document';commands=[]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
receipt={'status':'RUNNING','scope':'Full original Order model; application-owned typed generated-Q/audited-save document service over public reference/document SPI','sourceHashes':{n:sha(source/n) for n in ['main.cpp','document_support.hpp','document_service.hpp','strict_json.hpp']},'binarySha256':sha(binary),'privateDirectory':str(private),'commands':commands}
def save():(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
def require(ok,label):
 if not ok:raise ValueError(label)
def write(name,data):
 p=private/name;fd=os.open(p,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
 with os.fdopen(fd,'w') as f:json.dump(data,f,ensure_ascii=False)
 return p
def load(name):return json.loads((private/name).read_text())
def safe_wire(name):
 data=load(name);token=data.pop('documentToken');data['credentialSummary']={'bytes':len(token.encode()),'sha256':hashlib.sha256(token.encode()).hexdigest(),'keyId':token.split('.')[1]};return data
def capture(label):
 with sqlite3.connect(database.resolve().as_uri()+'?mode=ro',uri=True) as c:
  c.row_factory=sqlite3.Row;names=[r[0] for r in c.execute("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name")]
  require(names==['commerce_platform_data','customer_order_data','document_commands','document_permissions','order_item_data','order_status_data','teaql_id_space'],'Unexpected data table before sanitized capture')
  data={'databaseSha256':sha(database),'tables':{}}
  for name in names:
   rows=[dict(r) for r in c.execute('SELECT * FROM "'+name+'" ORDER BY 1,2')]
   if name=='document_commands':
    for row in rows:
     for field in ['request_json','result_json']:
      raw=row.pop(field);parsed=json.loads(raw);token=parsed.pop('documentToken');row[field+'Summary']={'sha256':hashlib.sha256(raw.encode()).hexdigest(),'bytes':len(raw.encode()),'credentialSha256':hashlib.sha256(token.encode()).hexdigest(),'credentialBytes':len(token.encode()),'keyId':token.split('.')[1],'publicFixtureProjection':parsed}
   data['tables'][name]={'schema':[dict(r) for r in c.execute('PRAGMA table_info("'+name+'")')],'rows':rows}
 fd=os.open(private/(label+'.sqlite'),os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
 with os.fdopen(fd,'wb') as f:f.write(database.read_bytes())
 (out/(label+'-sanitized-sql.json')).write_text(json.dumps(data,indent=2)+'\n');return data

def run(label,mode,input_value=None,output_name=None,expected_code=0,marker=None,actor=None,root=None,control=None,keyset=None,environment=None):
 args=[str(binary),mode,str(database),str(private)]
 if mode in ['permission','keygen']:args+=[input_value]
 elif mode in ['open','accept']:
  args+=[str(input_value),str(private/output_name)]
  options=[actor,root,control,keyset,environment];defaults=['fixture-alice','1','300' if mode=='open' else 'none','v1','fixture']
  last=max((i for i,v in enumerate(options) if v is not None),default=-1)
  args +=[str(options[i] if options[i] is not None else defaults[i]) for i in range(last+1)]
 try:
  p=subprocess.run(args,cwd=private,env=dict(os.environ,TEAQL_LOG_FORMAT='json',TEAQL_LOG_ENDPOINT=str(private/'runtime.log')),text=True,capture_output=True,timeout=120)
 except subprocess.TimeoutExpired as error:
  for channel,body in [('stdout',error.stdout),('stderr',error.stderr)]:
   fd=os.open(private/(label+'.timeout.'+channel),os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
   with os.fdopen(fd,'wb') as f:f.write(body if isinstance(body,bytes) else (body or '').encode())
  commands.append({'label':label,'args':args,'exitCode':None,'timedOutSeconds':120,'subprocessRunKilledAndReapedChild':True});save();raise
 # First persist full streams privately. Public copies are released only after checking.
 for channel,body in [('stdout',p.stdout),('stderr',p.stderr)]:
  fd=os.open(private/(label+'.'+channel),os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
  with os.fdopen(fd,'w') as f:f.write(body)
  require(not re.search(r'tqd1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{30,}',body),'Credential detected in process stream; retain it privately and fix logging')
  (out/(label+'.'+channel)).write_text(body)
 commands.append({'label':label,'args':args,'exitCode':p.returncode,'expectedExitCode':expected_code,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});save()
 require(p.returncode==expected_code,'Actual native status differs: '+label)
 if marker:require(marker in p.stdout,'Actual native outcome differs: '+label)
 print(label,'PASS',flush=True);return p
save()
try:
 run('init','init',marker='DOCUMENT_FIXTURE_INITIALIZED');capture('initial')
 run('open','open','ORD-2026-1001','opened.json',marker='OPEN_SUCCESS');doc=load('opened.json')
 audit={**doc,'commandId':'audit-failed-after-commit'};audit['body']['lines'][0]['quantity']='4';af=write('audit-request.json',audit)
 run('audit','accept',af,'audit-not-written.json',expected_code=2,marker='DOCUMENT_UNDERLYING AUDIT_AFTER_COMMIT',control='audit');require(not (private/'audit-not-written.json').exists(),'Audit failure emitted a success file');capture('audit-committed');before=sha(database)
 run('audit-retry','accept',af,'audit-reconciled.json',marker='REPLAY_SUCCESS revision=2');require(sha(database)==before and load('audit-reconciled.json')['body']['totalMinor']=='6350','Audit reconciliation changed committed business data')
 run('drop-open','open','ORD-2026-1001','drop-open.json',marker='OPEN_SUCCESS');drop={**load('drop-open.json'),'commandId':'lost-response'};drop['body']['lines'][0]['quantity']='5';df=write('drop-request.json',drop)
 run('drop','accept',df,'drop-not-written.json',expected_code=10,marker='RESPONSE_LOST_AFTER_COMMIT',control='drop');require(not (private/'drop-not-written.json').exists(),'Lost-response control emitted a success file');capture('drop-committed');before=sha(database)
 run('drop-retry','accept',df,'drop-reconciled.json',marker='REPLAY_SUCCESS revision=3');require(sha(database)==before and load('drop-reconciled.json')['body']['totalMinor']=='7600','Lost response reconciliation changed data')
 run('race-open','open','ORD-2026-1001','race-open.json',marker='OPEN_SUCCESS');race={**load('race-open.json'),'commandId':'concurrent-same-command'};race['body']['lines'][0]['quantity']='6';rf=write('race-request.json',race)
 children=[]
 try:
  for i in range(2):
   args=[str(binary),'accept',str(database),str(private),str(rf),str(private/f'race-{i}.json')]
   o=(private/f'race-{i}.stdout').open('x');e=(private/f'race-{i}.stderr').open('x');os.chmod(o.name,0o600);os.chmod(e.name,0o600)
   p=subprocess.Popen(args,cwd=private,env=dict(os.environ,TEAQL_LOG_FORMAT='json',TEAQL_LOG_ENDPOINT=str(private/f'race-{i}.runtime.log')),stdout=o,stderr=e,text=True);children.append((p,o,e,args))
  for i,(p,o,e,args) in enumerate(children):
   try:rc=p.wait(timeout=120)
   except subprocess.TimeoutExpired:p.kill();p.wait();raise
   finally:o.close();e.close()
   stdout=(private/f'race-{i}.stdout').read_text();stderr=(private/f'race-{i}.stderr').read_text();require(not re.search(r'tqd1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{30,}',stdout+stderr),'Credential in concurrent streams')
   (out/f'race-{i}.stdout').write_text(stdout);(out/f'race-{i}.stderr').write_text(stderr)
   commands.append(dict(label=f'race-{i}',args=args,exitCode=rc,expectedExitCode=0,reaped=True));save();require(rc==0 and 'SUCCESS revision=4' in stdout,'Concurrent native operation failed')
  require(load('race-0.json')==load('race-1.json'),'Same-command concurrent results differ')
  outs=[(private/f'race-{i}.stdout').read_text() for i in range(2)];require(sum('ACCEPT_SUCCESS' in s for s in outs)==1 and sum('REPLAY_SUCCESS' in s for s in outs)==1,'Concurrent outcomes were not one commit and one replay')
 finally:
  for p,o,e,args in children:
   if p.poll() is None:p.kill()
   p.wait();o.close();e.close()
 final=capture('final');roots=final['tables']['customer_order_data']['rows'];lines=final['tables']['order_item_data']['rows'];journals=final['tables']['document_commands']['rows']
 require(roots[0]['version']==4 and roots[0]['total_minor']==8850 and lines[0]['version']==4 and lines[0]['quantity']==6 and len(journals)==3,'Recovery/concurrency physical state differs')
 receipt.update(status='PASS',nativeCommands=len(commands),finalDatabaseSha256=sha(database),concurrentChildrenReaped=True);save();print('FULL_ORDER_DOCUMENT_AUDIT_LOSS_CONCURRENCY_PASS')
except Exception as error:receipt.update(status='FAIL',error=str(error));save();raise
