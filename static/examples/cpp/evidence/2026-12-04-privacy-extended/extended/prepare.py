import hashlib,json,shutil,subprocess,uuid,xml.etree.ElementTree as E
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/privacy-extended';work=root/'.alignment/cache/privacy-extended';model=work/'models'
if work.exists():raise ValueError('Fresh consumer required')
if shutil.disk_usage(root).free<4*1024**3:raise ValueError('Need 4 GiB free')
model.mkdir(parents=True);source=root/'static/examples/cpp/school/privacy/model.xml';tree=E.parse(source);r=tree.getroot();parent=r.attrib['model_uuid'];r.set('parent_model_uuid',parent);r.set('model_uuid',str(uuid.uuid4()));r.set('version','1.0.1');school=r.find('school');school.set('contact_hint','string()?');school.set('audit_payload','jsonMe()?');school.set('_audit_mask_fields','address,contact_hint,audit_payload');tree.write(model/'main.xml',encoding='utf-8',xml_declaration=True)
(out/'source-model.xml').write_bytes((model/'main.xml').read_bytes())
records=[]
(out/'cleanup-registry.json').write_text(json.dumps({'consumer':str(work),'disposable':[str(work/'workspace/build'),str(work/'workspace/domain.zip')],'stableConanCache':str(root/'.alignment/cache/native-runner/conan-release'),'preserve':['models','emitted SDK','databases','fixtures','expected outputs','diagnostics']},indent=2)+'\n')
def run(label,args,cwd=root):
 p=subprocess.run(args,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=180)
 (out/(label+'.stdout')).write_text(p.stdout);(out/(label+'.stderr')).write_text(p.stderr)
 records.append({'label':label,'args':list(map(str,args)),'exitCode':p.returncode,'stdoutSha256':hashlib.sha256(p.stdout.encode()).hexdigest(),'stderrSha256':hashlib.sha256(p.stderr.encode()).hexdigest()});(out/'commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if p.returncode:raise ValueError(label+' failed; see retained stdout/stderr')
 return p.stdout
stamp=lambda:run('stamp-'+str(len(records)),['python3',str(root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py'),'stamp','--input',str(model)])
def cli(label,target,*args):
 stamp();return run(label,['cargo-teaql','--input',str(model),'--endpoint-prefix','https://api.teaql.io/latest/',target,*map(str,args)])
report=cli('evaluate','evaluate')
if '**Errors**: 0' not in report:raise ValueError('Review model errors first')
run('generator-version',['cargo-teaql','--endpoint-prefix','https://api.teaql.io/latest/','version'])
cli('generate','cpp-app-console','--output',work/'workspace')
run('markers',['python3','tools/context_markers.py','--check'],work/'workspace')
for action in ['query','write','expression']:cli('assist-'+action,'cpp-assist-'+action+'/school')
for field in ['address','contact_hint','audit_payload']:
 for action in ['write','expression']:cli('assist-'+action+'-'+field,'cpp-assist-'+action+'/school.'+field)
print('PRIVACY_MODEL_AND_SCOPED_ASSIST_PREPARED; native behavior not yet tested')
