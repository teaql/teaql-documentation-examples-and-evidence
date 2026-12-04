import hashlib,json,subprocess
from pathlib import Path
root=Path.cwd();out=root/'artifacts/cpp-alignment/linux-ci/current-school-local';workspace=root/'.alignment/cache/linux-ci/school-source-v1/workspace';binary=workspace/'build-current/cpp_app_console/teaql_school_oracle';selection=json.loads((workspace/'build-current/runtime_selection.json').read_text())
if selection['mode']!='release' or selection['runtime_version']!='0.2.0' or '/cpp-installed-guard-erased-candidate/' not in selection['package_directory']:raise ValueError('Expected explicit installed source correction')
records=[]
for round in range(1,6):
 target=out/('round-'+str(round))
 args=['python3','scripts/cpp-school-oracle.py','--binary',str(binary),'--output',str(target),'--fixtures',str(root/'static/examples/school/advanced')]
 p=subprocess.run(args,cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=180)
 (out/('round-'+str(round)+'.stdout')).write_text(p.stdout);(out/('round-'+str(round)+'.stderr')).write_text(p.stderr)
 raw=json.loads((target/'execution.json').read_text());records.append({'round':round,'args':args,'exitCode':p.returncode,'status':raw['status'],'passed':raw.get('passedCases'),'total':raw.get('totalCases'),'error':raw.get('error')})
 (out/'rounds.json').write_text(json.dumps(records,indent=2)+'\n')
 if p.returncode!=0 or raw['status']!='PASS' or raw.get('passedCases')!=34 or raw.get('totalCases')!=34 or raw.get('error'):raise ValueError('Full unchanged native contract failed: '+str(records[-1]))
print('CURRENT_SCHOOL_SOURCE_PASS_34_OF_34_IN_5_REPETITIONS; repetitions do not add cases')
(out/'receipt.json').write_text(json.dumps({'status':'PASS','runtimeSelection':selection,'sourceCommit':'2a0565ae8c8e959e2d62dc8d86848fc4da959898','publicPackage':False,'binarySha256':hashlib.sha256(binary.read_bytes()).hexdigest(),'runnerSha256':hashlib.sha256((root/'scripts/cpp-school-oracle.py').read_bytes()).hexdigest(),'originalRunnerSha256':hashlib.sha256((root/'static/examples/cpp/run_school_oracle.py').read_bytes()).hexdigest(),'canonicalCases':34,'repetitions':5,'rounds':records,'qualification':'Rebuilt existing public-generated SDK against the retained explicit source install; no new generation claim'},indent=2)+'\n')
