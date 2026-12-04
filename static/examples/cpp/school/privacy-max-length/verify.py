"""Execute the real privacy lifecycle and independent read-only/negative gates."""
import argparse,hashlib,json,os,re,subprocess,sys
from collections import Counter
from pathlib import Path

ACK='I_UNDERSTAND_SENSITIVE_DATA_MAY_BE_WRITTEN_TO_DISK'
MARKERS=['SYNTHETIC-ADDRESS-EXTENDED-2026','SYNTHETIC-PAYLOAD-EXTENDED-2026','SYNTHETIC-CONTACT-EXTENDED-2026','SYNTHETIC-PASSWORD-EXTENDED-2026']
CASES=[
 {'id':'default-file','ack':None,'plain':False,'format':None,'sink':'default'},
 {'id':'empty-stdout','ack':'','plain':False,'format':'json','sink':'stdout'},
 {'id':'invalid-stderr','ack':'true','plain':False,'format':'json','sink':'stderr'},
 {'id':'wrong-case-file','ack':ACK.lower(),'plain':False,'format':'json','sink':'file'},
 {'id':'ack-file','ack':ACK,'plain':True,'format':'json','sink':'file'},
 {'id':'ack-silent-categories','ack':ACK,'plain':True,'format':'json','sink':'file','silent':True},
 {'id':'human-masked','ack':None,'plain':False,'format':'human','sink':'file'},
 {'id':'human-ack-stdout','ack':ACK,'plain':True,'format':'human','sink':'stdout'},
]
def require(ok,message):
 if not ok:raise ValueError(message)
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main(binary,output):
 source=Path(__file__).resolve().parent;binary=binary.resolve();output=output.resolve()
 require(not output.exists(),'Retain previous matrix outputs');output.mkdir(parents=True)
 receipt={'schemaVersion':1,'status':'RUNNING','binarySha256':digest(binary),'sourceSha256':digest(source/'main.cpp'),'verifierSha256':digest(Path(__file__)),'python':sys.version,'commands':[],'cohorts':[],'limits':'Linux public 0.2.0 SQLite fixture, not encryption/authentication or other hosts'}
 def save():(output/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
 save()
 def command(label,args,env,cwd):
  stdout=output/(label+'.stdout');stderr=output/(label+'.stderr')
  p=subprocess.run(args,cwd=cwd,env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=120)
  stdout.write_text(p.stdout);stderr.write_text(p.stderr)
  receipt['commands'].append({'label':label,'args':list(map(str,args)),'exitCode':p.returncode,'stdout':str(stdout.relative_to(output)),'stderr':str(stderr.relative_to(output)),'stdoutSha256':digest(stdout),'stderrSha256':digest(stderr)});save()
  require(p.returncode==0,label+' failed; retain all native/SQL diagnostics')
  return p
 base={k:v for k,v in os.environ.items() if not (k.startswith('TEAQL_LOG_') or k.startswith('TEAQL_SQL_') or k.startswith('TEAQL_AUDIT_') or k.startswith('TEAQL_TOOL_') or k in ['TEAQL_DOMAIN','TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS','TEAQL_TRACE_MODE','TEAQL_TRACE_OFF_ACK'])}
 try:
  native_commands=0;sql_commands=0
  for case in CASES:
   folder=output/case['id'];folder.mkdir();database=folder/'database.sqlite';env=dict(base);settings={}
   if case['ack'] is not None:settings['TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS']=case['ack']
   if case['format'] is not None:settings['TEAQL_LOG_FORMAT']=case['format']
   if case['sink'] in ['stdout','stderr']:settings['TEAQL_LOG_ENDPOINT']=case['sink']
   elif case['sink']=='file':settings['TEAQL_LOG_ENDPOINT']=str(folder/'runtime.log')
   if case.get('silent'):settings.update(TEAQL_SQL_LOG='_silent',TEAQL_AUDIT_LOG='_silent',TEAQL_TOOL_LOG='_silent')
   env.update(settings);cohort={**case,'environment':settings,'native':[],'sqlSnapshots':[],'status':'RUNNING'};receipt['cohorts'].append(cohort);save();before=None;channel=[]
   for state in ['seed','secret','clear']:
    label=case['id']+'-'+state;p=command(label,[str(binary),state,'plain' if case['plain'] else 'masked',str(database)],env,folder);native_commands+=1
    fields=[json.loads(line[len('AUDIT_FIELD '):]) for line in p.stdout.splitlines() if line.startswith('AUDIT_FIELD ')]
    require(fields,'Missing actual custom sink fields');require(not any(MARKERS[3] in str(f) for f in fields),'Credential reached custom safe sink')
    cohort['native'].append({'phase':state,'fields':fields});channel.append(p.stdout if case['sink']=='stdout' else p.stderr if case['sink']=='stderr' else '')
    before_args=['--before',str(before)] if before else []
    normal=command(label+'-sql',[sys.executable,str(source/'check_database.py'),str(database),state,*before_args],env,folder);sql_commands+=1;snapshot=json.loads(normal.stdout)
    snap=folder/(state+'-snapshot.json');snap.write_text(normal.stdout)
    optimized=command(label+'-sql-optimized',[sys.executable,'-O',str(source/'check_database.py'),str(database),state,*before_args],env,folder);sql_commands+=1
    require(json.loads(optimized.stdout)==snapshot,'Ordinary/optimized SQL differs')
    cohort['sqlSnapshots'].append(str(snap.relative_to(output)))
    if state in ['seed','secret'] and case['id']=='default-file':
     # Retain stage-specific source DBs before later legitimate updates.
     import sqlite3
     stage=folder/(state+'-before-next-mutation.sqlite')
     with sqlite3.connect(database.resolve().as_uri()+'?mode=ro',uri=True) as src,sqlite3.connect(stage) as dst:src.backup(dst)
    before_hash=digest(database)
    read=command(label+'-readback',[str(binary),'read-'+state,'plain' if case['plain'] else 'masked',str(database)],env,folder);native_commands+=1
    require(digest(database)==before_hash,'Native readback changed SQLite bytes')
    channel.append(read.stdout if case['sink']=='stdout' else read.stderr if case['sink']=='stderr' else '')
    for options,suffix in [([],''),(['-O'],'-optimized')]:
     after=command(label+'-readback-sql'+suffix,[sys.executable,*options,str(source/'check_database.py'),str(database),state,'--before',str(snap),'--unchanged'],env,folder);sql_commands+=1
     require(json.loads(after.stdout)==snapshot,'Readback changed all-column snapshot')
    before=snap
   if case['sink'] in ['default','file']:
    log=folder/('logs/teaql.log' if case['sink']=='default' else 'runtime.log');require(log.is_file(),'Expected real local RuntimeLogger sink missing');text=log.read_text();cohort['runtimeLogSha256']=digest(log);cohort['runtimeLog']=str(log.relative_to(output))
   else:text='\n'.join(channel)
   ordinary='\n'.join(line for line in text.splitlines() if not line.startswith(('PASS ','AUDIT_FIELD ','PRIVACY_EXTENDED_')))
   require(not any(marker in ordinary for marker in MARKERS),'Ordinary Context logger leaked a synthetic business marker')
   if case['format']=='human':
    require(' [TeaQL][' in ordinary and not any(line.startswith('{') for line in ordinary.splitlines()),'Human format did not reach selected sink')
    events=Counter(re.findall(r'\[(?:INFO|WARN|ERROR|DEBUG)\] ([a-z]+\.[a-z]+)',ordinary))
   else:
    records=[json.loads(line) for line in ordinary.splitlines() if line.startswith('{')]
    require(records and all(r.get('runtime')=='cpp' for r in records),'Missing actual C++ JSON runtime records')
    events=Counter(r['event'] for r in records)
   require(events['sql.success']>0 and events['audit.event']>0 and events['runtime.start']==6,'Actual SQL/audit/start evidence missing')
   cohort['runtimeEvents']=dict(events);cohort['status']='PASS';save();print(case['id'],'PASS',dict(events),flush=True)
  expected=receipt['cohorts'][0]['runtimeEvents']
  require(all(c['runtimeEvents']==expected for c in receipt['cohorts']),'Formats/ack/category controls changed ordinary Context operation coverage')
  # Every helper check is real native code. Only synthetic constants are used.
  command('helpers',[str(binary),'helpers','masked',str(output/'unused.sqlite')],base,output);native_commands+=1
  for state,path in [('seed',output/'default-file/seed-before-next-mutation.sqlite'),('secret',output/'default-file/secret-before-next-mutation.sqlite'),('clear',output/'default-file/database.sqlite')]:
   command('negative-'+state,[sys.executable,str(source/'test_checker.py'),str(path),state,str(output/('negative-'+state))],base,output)
  receipt.update(status='PASS',nativeCommands=native_commands,independentSQLCommands=sql_commands,cohortCount=len(CASES),sameOperationFormatAndSinkCoverage=True)
 except Exception as e:receipt.update(status='FAIL',error=str(e));raise
 finally:save()
 print('PRIVACY_MATRIX_PASS',receipt['nativeCommands'],receipt['independentSQLCommands'])
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('binary',type=Path);p.add_argument('output',type=Path);a=p.parse_args();main(a.binary,a.output)
