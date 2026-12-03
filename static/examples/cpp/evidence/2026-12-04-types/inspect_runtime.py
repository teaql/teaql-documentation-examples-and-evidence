from pathlib import Path
import subprocess,os,signal,json
root=Path.cwd();out=root/'artifacts/cpp-alignment/types';args=['gdb','-q','--batch','-x',str(out/'subtype-runtime-inspection.gdb'),'--args',str(root/'.alignment/cache/type-probe/complete/workspace/build/cpp_app_console/teaql_scalar_types'),'readback',str(root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/types/fixture.json'),str(out/'run-3.sqlite')]
with (out/'framework-inspection.stdout').open('xb') as stdout,(out/'framework-inspection.stderr').open('xb') as stderr:
 child=subprocess.Popen(args,stdout=stdout,stderr=stderr,start_new_session=True,env={**os.environ,'TEAQL_LOG_ENDPOINT':str(out/'framework-inspection.runtime.log')})
 try:code=child.wait(timeout=120)
 except subprocess.TimeoutExpired:
  os.killpg(child.pid,signal.SIGTERM)
  try:child.wait(timeout=5)
  except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
  code=124
(out/'framework-inspection.execution.json').write_text(json.dumps({'exitCode':code,'args':args,'scope':'Inspect owner and literal identity arguments at the public framework decode_runtime_subtype function; no generated domain source opened or searched; diagnostic only, not acceptance'},indent=2)+'\n');print('gdb inspection',code);raise SystemExit(code)
