import hashlib,json,subprocess,os
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/privacy-max-length';work=root/'.alignment/cache/privacy-max-length';records=[]
def run(label,args,cwd=root):
 p=subprocess.run(args,cwd=cwd,text=True,capture_output=True,timeout=180)
 for suffix,value in [('stdout',p.stdout),('stderr',p.stderr)]:(out/(label+'.'+suffix)).write_text(value)
 records.append({'label':label,'args':list(map(str,args)),'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(out/'commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if p.returncode:raise ValueError(label+' failed; original diagnostics retained')
 return p.stdout
def cli(label,target,*args):
 run('stamp-'+str(len(records)),['python3',os.environ['TEAQL_SKILL_DIR']+'/scripts/model_provenance.py','stamp','--input',str(work/'models')])
 return run(label,['cargo-teaql','--input',str(work/'models'),'--endpoint-prefix','https://api.teaql.io/latest/',target,*map(str,args)])
report=cli('evaluate','evaluate')
if '**Errors**: 0' not in report:raise ValueError('Review Markdown model diagnostics before generation')
(out/'evaluated-model.xml').write_bytes((work/'models/main.xml').read_bytes())
run('version',['cargo-teaql','--endpoint-prefix','https://api.teaql.io/latest/','version'])
cli('generate','cpp-app-console','--output',work/'workspace')
run('markers',['python3','tools/context_markers.py','--check'],work/'workspace')
for action in ['query','write','expression']:cli('assist-'+action,'cpp-assist-'+action+'/school')
for field in ['address','contact_hint','audit_payload']:cli('assist-field-'+field,'cpp-assist-query/school.'+field)
print('MAX_LENGTH_MODEL_EVALUATED_GENERATED_ASSISTED')
