import hashlib,json,os,subprocess
from pathlib import Path
root=Path.cwd();base=root/'artifacts/cpp-alignment/privacy-extended';binary=root/'.alignment/cache/privacy-extended/workspace/build/cpp_app_console/teaql_console';records=[]
for name,plain in [('default',False),('ack',True)]:
 out=base/('smoke-v4-'+name)
 if out.exists():raise ValueError('Preserve existing run')
 out.mkdir();env={k:v for k,v in os.environ.items() if not (k.startswith('TEAQL_LOG_') or k.startswith('TEAQL_SQL_') or k.startswith('TEAQL_AUDIT_') or k.startswith('TEAQL_TOOL_') or k in ['TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS','TEAQL_TRACE_MODE','TEAQL_TRACE_OFF_ACK'])};env.update(TEAQL_LOG_FORMAT='json',TEAQL_LOG_ENDPOINT=str(out/'runtime.log'))
 if plain:env['TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS']='I_UNDERSTAND_SENSITIVE_DATA_MAY_BE_WRITTEN_TO_DISK'
 for phase in ['seed','read-seed','secret','read-secret','clear','read-clear']:
  args=[str(binary),phase,'plain' if plain else 'masked',str(out/'database.sqlite')]
  p=subprocess.run(args,cwd=out,env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=120)
  (out/(phase+'.stdout')).write_text(p.stdout);(out/(phase+'.stderr')).write_text(p.stderr)
  records.append({'cohort':name,'phase':phase,'args':args,'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(base/'smoke-v4-commands.json').write_text(json.dumps(records,indent=2)+'\n')
  print(name,phase,p.returncode,flush=True)
  if p.returncode:raise ValueError('Native business failure: '+name+'/'+phase)
print('PRIVACY_V4_BUSINESS_SMOKE_COMPLETE')
