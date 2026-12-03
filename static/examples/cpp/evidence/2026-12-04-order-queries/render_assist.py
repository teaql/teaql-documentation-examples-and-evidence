from pathlib import Path
import os,subprocess,json
r=Path.cwd();out=r/'artifacts/cpp-alignment/order-queries';repo=r/'.alignment/workspaces/teaql-code-gen';model=r/'.alignment/cache/order-reader/order/models/main.xml';helper=r/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py';cp=os.pathsep.join([str(repo/'generator/target/classes'),str(repo/'model/target/classes'),(r/'.alignment/cache/generator-classpath.txt').read_text().strip()])
subprocess.run(['python3',str(helper),'stamp','--input',str(model)],check=True,capture_output=True,timeout=60)
args=['/home/philip/.sdkman/candidates/java/17.0.0-tem/bin/java','--class-path',cp,str(repo/'docs/cpp/evidence/2026-12-04-assist/RenderCppAssist.java'),str(model),'cpp-assist-list-page/customer_order']
with (out/'source-qualified-list-page.md').open('xb') as stdout,(out/'source-qualified-list-page.stderr').open('xb') as stderr: result=subprocess.run(args,stdout=stdout,stderr=stderr,timeout=120)
(out/'source-qualified-list-page.execution.json').write_text(json.dumps(dict(args=args,exitCode=result.returncode,sourceCommit=subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip(),publicServiceDeployment=False),indent=2)+'\n');raise SystemExit(result.returncode)
