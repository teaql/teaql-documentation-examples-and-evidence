from pathlib import Path
import json,hashlib,subprocess,shutil
root=Path.cwd();src=root/'artifacts/cpp-alignment/secure-document';workspace=root/'.alignment/cache/secure-document/workspace';records=[]
for name in ['main.cpp','document_service.hpp','document_support.hpp','strict_json.hpp']:shutil.copyfile(src/name,workspace/'cpp_app_console/src'/name)
for label,args in [('build',['cmake','--build','build','--parallel','2']),('ctest',['ctest','--test-dir','build','--output-on-failure'])]:
 with (src/f'document-v5-{label}.stdout').open('w') as o,(src/f'document-v5-{label}.stderr').open('w') as e:p=subprocess.run(args,cwd=workspace,stdout=o,stderr=e)
 records.append(dict(label=label,args=args,exitCode=p.returncode,sourceHashes={n:hashlib.sha256((src/n).read_bytes()).hexdigest() for n in ['main.cpp','document_service.hpp','document_support.hpp','strict_json.hpp']}));(src/'document-v5-build-commands.json').write_text(json.dumps(records,indent=2)+'\n')
 print(label,p.returncode,flush=True)
 if p.returncode:raise SystemExit(p.returncode)
