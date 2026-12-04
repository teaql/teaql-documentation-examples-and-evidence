from pathlib import Path
import hashlib,json,os,signal,subprocess,sys,time,xml.etree.ElementTree as ET
root=Path.cwd();base=root/'.alignment/cache/model-workflow';output=root/'artifacts/cpp-alignment/model-workflow';original=root/'static/examples/cpp/school/model.xml';records=[]
with (root/'.alignment/cleanup-registry.jsonl').open('a') as file:file.write(json.dumps(dict(created=time.time(),scope=str(base/'providers'),kind='owned C++ provider generation probes',cleanup='Join/reap CLI; retain models/reports/generated source identities; reclaim only transport archives and future disposable build outputs'))+'\n')
def run(name,args,expected=None):
 with (output/(name+'.stdout')).open('xb') as stdout,(output/(name+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(list(map(str,args)),stdout=stdout,stderr=stderr,start_new_session=True)
  try:code=child.wait(timeout=180)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 records.append(dict(name=name,args=list(map(str,args)),exitCode=code));(output/'provider-commands.json').write_text(json.dumps(records,indent=2)+'\n')
 if expected is not None and code!=expected:raise RuntimeError('Unexpected result: '+name+'='+str(code))
 return code,(output/(name+'.stdout')).read_text(),(output/(name+'.stderr')).read_text()
for provider in ['postgres','mysql','mem','unset']:
 target=base/'providers'/provider;models=target/'models';models.mkdir(parents=True)
 tree=ET.parse(original);entry=tree.getroot()
 if provider=='unset':entry.attrib.pop('data_service',None)
 else:entry.set('data_service',provider)
 ET.indent(tree,space='  ');temporary=models/'main.xml.tmp';tree.write(temporary,encoding='UTF-8',xml_declaration=True);ET.parse(temporary);temporary.replace(models/'main.xml')
 for action in ['evaluate','cpp-app-console']:
  run(provider+'-'+action+'-stamp',[sys.executable,root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py','stamp','--input',models],0)
  args=['cargo','teaql','--input',models,'--endpoint-prefix','https://api.teaql.io/latest/',action]
  if action=='cpp-app-console':args+=['--output',target/'workspace']
  code,text,stderr=run(provider+'-'+action,args,0 if action=='evaluate' else 1 if provider!='unset' else None)
  if action=='evaluate' and '- **Errors**: 0' not in text:raise RuntimeError('Model not ready: '+provider)
  if action=='cpp-app-console' and provider!='unset' and 'C++ edge generation supports SQLite only' not in text+stderr:raise RuntimeError('Expected target-specific rejection missing: '+provider)
  print(provider,action,code,flush=True)
report=dict(status='OBSERVED',providers=[r for r in records if r['name'].endswith('cpp-app-console')],publicGeneratorBuild='20261203.115143',qualification='Named unsupported providers require target-specific nonzero rejection; unset result is recorded independently, not promoted to native verification')
(output/'provider-receipt.json').write_text(json.dumps(report,indent=2)+'\n')
