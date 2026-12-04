import hashlib,json,os,subprocess
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage-file-model';work=root/'.alignment/cache/object-storage-file-model';rows=json.loads((out/'commands.json').read_text())
def run(label,args,cwd=root):
 p=subprocess.run(args,cwd=cwd,text=True,capture_output=True,timeout=180)
 for suffix,text in [('stdout',p.stdout),('stderr',p.stderr)]:(out/(label+'.'+suffix)).write_text(text)
 rows.append({'label':label,'args':list(map(str,args)),'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(out/'commands.json').write_text(json.dumps(rows,indent=2)+'\n')
 if p.returncode:raise ValueError(label+' failed; retain all output and exact model')
 return p.stdout
def cli(label,target,*args):
 run('stamp-'+str(len(rows)),['python3',os.environ['TEAQL_SKILL_DIR']+'/scripts/model_provenance.py','stamp','--input',str(work/'models')])
 return run(label,['cargo-teaql','--input',str(work/'models'),'--endpoint-prefix','https://api.teaql.io/latest/',target,*map(str,args)])
run('version',['cargo-teaql','--endpoint-prefix','https://api.teaql.io/latest/','version'])
cli('generate','cpp-app-console','--output',work/'workspace')
run('markers',['python3','tools/context_markers.py','--check'],work/'workspace')
for action in ['query','write','expression']:cli('assist-'+action,'cpp-assist-'+action+'/school')
for field in ['contract','cover']:cli('assist-field-'+field,'cpp-assist-query/school.'+field)
print('FILE_MODEL_CPP_GENERATION_AND_ASSIST_COMPLETE; NATIVE_BINDING_NOT_YET_VERIFIED')
