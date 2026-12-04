import hashlib,json,subprocess
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/privacy-extended';work=root/'.alignment/cache/privacy-extended';model=work/'models';records=json.loads((out/'commands.json').read_text())
def run(label,args,cwd=root):
 p=subprocess.run(args,cwd=cwd,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=120)
 (out/(label+'.stdout')).write_text(p.stdout);(out/(label+'.stderr')).write_text(p.stderr)
 records.append({'label':label,'args':list(map(str,args)),'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(out/'commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if p.returncode:raise ValueError(label+' failed')
for field in ['address','contact_hint','audit_payload']:
 run('resume-stamp-'+field,['python3',str(root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py'),'stamp','--input',str(model)])
 run('assist-field-'+field,['cargo-teaql','--input',str(model),'--endpoint-prefix','https://api.teaql.io/latest/','cpp-assist-query/school.'+field])
files={str(p.relative_to(work/'workspace/cpp_lib_core/lib')):hashlib.sha256(p.read_bytes()).hexdigest() for p in (work/'workspace/cpp_lib_core/lib').rglob('*') if p.is_file()}
if len(files)!=13:raise ValueError('Unexpected SDK identity')
(work/'generated-files.json').write_text(json.dumps(files,indent=2)+'\n');(out/'generated-files.json').write_text(json.dumps(files,indent=2)+'\n')
archive=work/'workspace/domain.zip';(out/'archive-identity.json').write_text(json.dumps({'path':str(archive),'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'cleanup':'registered archive removed after generation child exit; extracted SDK retained'},indent=2)+'\n');archive.unlink()
(out/'evaluated-model.xml').write_bytes((model/'main.xml').read_bytes())
print('SCOPED_QUERY_FIELD_ASSIST_READY SDK13; no native result yet')
