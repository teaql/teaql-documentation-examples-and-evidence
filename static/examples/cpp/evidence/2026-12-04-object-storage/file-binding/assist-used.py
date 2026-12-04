import hashlib,json,os,subprocess
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage-file-model';work=root/'.alignment/cache/object-storage-file-model';rows=[]
for field in ['id','version','platform','school_type','name','address','established_date','student_capacity','active']:
 for label,args in [('used-stamp-'+field,['python3',os.environ['TEAQL_SKILL_DIR']+'/scripts/model_provenance.py','stamp','--input',str(work/'models')]),('used-field-'+field,['cargo-teaql','--input',str(work/'models'),'--endpoint-prefix','https://api.teaql.io/latest/','cpp-assist-query/school.'+field])]:
  p=subprocess.run(args,text=True,capture_output=True,timeout=180)
  for suffix,text in [('stdout',p.stdout),('stderr',p.stderr)]:(out/(label+'.'+suffix)).write_text(text)
  rows.append({'label':label,'args':args,'exitCode':p.returncode});(out/'used-field-commands.json').write_text(json.dumps(rows,indent=2)+'\n')
  if p.returncode:raise ValueError(label+' failed; preserve diagnostic')
print('ALL_USED_FIELD_ASSIST_RETAINED')
