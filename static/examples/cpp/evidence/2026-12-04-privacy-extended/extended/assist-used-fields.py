import hashlib,json,os,subprocess
from pathlib import Path
root=Path.cwd()
for name in ['privacy-extended','privacy-max-length']:
 out=root/'artifacts/cpp-alignment'/name;work=root/'.alignment/cache'/name;records=[]
 def run(label,args):
  p=subprocess.run(args,text=True,capture_output=True,timeout=180)
  (out/(label+'.stdout')).write_text(p.stdout);(out/(label+'.stderr')).write_text(p.stderr)
  records.append({'label':label,'args':args,'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(out/'used-field-commands.json').write_text(json.dumps(records,indent=2)+'\n')
  if p.returncode:raise ValueError(label+' failed; keep diagnostics')
 for field in ['id','version','platform','school_type','name','established_date','student_capacity','active']:
  run('used-stamp-'+field,['python3',os.environ['TEAQL_SKILL_DIR']+'/scripts/model_provenance.py','stamp','--input',str(work/'models')])
  run('used-field-'+field,['cargo-teaql','--input',str(work/'models'),'--endpoint-prefix','https://api.teaql.io/latest/','cpp-assist-query/school.'+field])
print('ALL_USED_FIELD_ASSIST_CAPTURED')
