from pathlib import Path
import hashlib,json,os,re,sqlite3,subprocess,time
site=Path.cwd();out=site/'artifacts/cpp-alignment/secure-document/business-v3';out.mkdir();private=site/'.alignment/private/secure-document/business-v3';private.mkdir(mode=0o700);database=private/'business.sqlite';binary=site/'.alignment/cache/secure-document/workspace/build/cpp_app_console/teaql_console';source=site/'artifacts/cpp-alignment/secure-document';commands=[]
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
 run('init','init',marker='DOCUMENT_FIXTURE_INITIALIZED');initial=capture('initial')
 run('open','open','ORD-2026-1001','opened.json',marker='OPEN_SUCCESS');doc=load('opened.json');require(doc['body']['totalMinor']=='3850' and len(doc['body']['lines'])==2,'Initial complete projection differs');(out/'open-sanitized.json').write_text(json.dumps(safe_wire('opened.json'),indent=2)+'\n')
 request={**doc,'commandId':'edit-quantity-1'};request['body']['lines'][0]['quantity']='4';request_file=write('quantity-request.json',request)
 run('update','accept',request_file,'accepted.json',marker='ACCEPT_SUCCESS revision=2');accepted=load('accepted.json');require(accepted['newRevision']=='2' and accepted['body']['totalMinor']=='6350' and accepted['body']['lines'][0]['quantity']=='4','Actual quantity update or arithmetic differs');state=capture('updated');before=sha(database)
 run('replay','accept',request_file,'replayed.json',marker='REPLAY_SUCCESS revision=2');require(load('replayed.json')==accepted and sha(database)==before,'Exact command replay changed response or DB bytes')
 stale=json.loads(json.dumps(request));stale['commandId']='stale-command';stale['body']['lines'][0]['quantity']='5';stale_file=write('stale-request.json',stale)
 run('stale','accept',stale_file,'stale-output.json',expected_code=2,marker='DOCUMENT_REVISION_CONFLICT');require(sha(database)==before,'Rejected stale edit changed DB')
 run('fresh-open','open','ORD-2026-1001','fresh.json',marker='OPEN_SUCCESS');fresh=load('fresh.json')
 readonly=json.loads(json.dumps(fresh));readonly['commandId']='readonly-change';readonly['body']['currencyCode']='EUR';readonly_file=write('readonly-request.json',readonly)
 run('readonly','accept',readonly_file,'readonly-output.json',expected_code=2,marker='DOCUMENT_PROJECTION_VIOLATION');require(sha(database)==before,'Projection rejection changed DB')
 rollback=json.loads(json.dumps(fresh));rollback['commandId']='rollback-command';rollback['body']['lines'][0]['quantity']='5';rollback_file=write('rollback-request.json',rollback)
 run('rollback','accept',rollback_file,'rollback-output.json',expected_code=2,marker='DOCUMENT_VALIDATION_FAILED',control='rollback');require(sha(database)==before,'Forced post-journal rollback changed database bytes')
 remove=json.loads(json.dumps(fresh));remove['commandId']='remove-pen';remove['body']['removedRowKeys']=[remove['body']['lines'][1]['rowKey']];remove['body']['lines']=remove['body']['lines'][:1];remove_file=write('remove-request.json',remove)
 run('remove','accept',remove_file,'removed.json',marker='ACCEPT_SUCCESS revision=3');removed=load('removed.json');require(removed['body']['totalMinor']=='5000' and len(removed['body']['lines'])==1,'Explicit removal result differs');capture('removed');before=sha(database)
 run('remove-replay','accept',remove_file,'removed-replay.json',marker='REPLAY_SUCCESS revision=3');require(load('removed-replay.json')==removed and sha(database)==before,'Removed-child command replay differs')
 run('noop-open','open','ORD-2026-1001','noop-open.json',marker='OPEN_SUCCESS');noop={**load('noop-open.json'),'commandId':'noop-command'};noop_file=write('noop-request.json',noop)
 run('noop','accept',noop_file,'noop-result.json',marker='ACCEPT_SUCCESS revision=3');require(load('noop-result.json')['newRevision']=='3','No-op advanced business version');capture('noop')
 run('revoke','permission','deny',marker='DOCUMENT_PERMISSION_UPDATED');before=sha(database)
 run('revoked-replay','accept',remove_file,'denied-output.json',expected_code=2,marker='ROUND_TRIP_REFERENCE_AUTHORIZATION_REQUIRED');require(sha(database)==before,'Revoked replay changed data')
 run('restore','permission','allow',marker='DOCUMENT_PERMISSION_UPDATED')
 receipt.update(status='PASS',nativeCommands=len(commands),scenario='initial/open/quantity/replay/stale/readonly/post-journal rollback/remove/replay/no-op/revoke/restore',finalDatabaseSha256=sha(database));capture('final');save();print('FULL_ORDER_DOCUMENT_INITIAL_WORKFLOW_PASS; INDEPENDENT_REDACTED_SQL_AND_BOUNDARY_CONTROLS_STILL_REQUIRED')
except Exception as error:receipt.update(status='FAIL',error=str(error));save();raise
