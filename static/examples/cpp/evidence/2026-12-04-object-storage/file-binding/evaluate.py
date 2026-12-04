import hashlib,json,os,subprocess
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/object-storage-file-model';work=root/'.alignment/cache/object-storage-file-model';rows=[]
for label,args in [('stamp',['python3',os.environ['TEAQL_SKILL_DIR']+'/scripts/model_provenance.py','stamp','--input',str(work/'models')]),('evaluate',['cargo-teaql','--input',str(work/'models'),'--endpoint-prefix','https://api.teaql.io/latest/','evaluate'])]:
 p=subprocess.run(args,text=True,capture_output=True,timeout=180)
 for suffix,text in [('stdout',p.stdout),('stderr',p.stderr)]:(out/(label+'.'+suffix)).write_text(text)
 rows.append({'label':label,'args':args,'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(out/'commands.json').write_text(json.dumps(rows,indent=2)+'\n')
 if p.returncode:raise ValueError('Model probe failed; keep complete diagnostic')
print('FILE_MODEL_EVALUATED; REVIEW_MARKDOWN_BEFORE_GENERATION')
