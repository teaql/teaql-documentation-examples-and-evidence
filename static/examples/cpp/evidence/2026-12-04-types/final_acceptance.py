from pathlib import Path
import json,subprocess,sys
root=Path.cwd();out=root/'artifacts/cpp-alignment/types';app=root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/types';runner=out/'run_native.py';commands=[]
def command(name,args,expected=0):
 r=subprocess.run(list(map(str,args)),capture_output=True,text=True,timeout=180)
 (out/(name+'.launcher.stdout')).write_text(r.stdout);(out/(name+'.launcher.stderr')).write_text(r.stderr)
 commands.append({'name':name,'args':list(map(str,args)),'exitCode':r.returncode,'expectedExitCode':expected});(out/'final-commands.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,r.returncode,flush=True)
 if r.returncode!=expected:raise RuntimeError('Unexpected native/checker result: '+name)
def sql(name,attempt,optimized=False):
 args=[sys.executable]+(['-O'] if optimized else[])+[app/'check_database.py',out/(attempt+'.sqlite'),app/'fixture.json'];r=subprocess.run(list(map(str,args)),capture_output=True,timeout=30);(out/(name+'.json')).write_bytes(r.stdout);(out/(name+'.stderr')).write_bytes(r.stderr)
 if r.returncode:raise RuntimeError('Independent SQL failure: '+name)
 return json.loads(r.stdout)
for attempt,build,phases,status in [('public-scalars-final','build',['scalars-seed','scalars-readback'],'PASS'),('public-full-final','build',['seed','readback'],'FAIL'),('source-full-final','build-source-candidate',['seed','readback'],'PASS')]:
 before=None
 for phase in phases:
  expected=1 if status=='FAIL' else 0
  command(attempt+'-'+phase,[sys.executable,runner,attempt,phase,build],expected)
  output=(out/(attempt+'-'+phase+'.stdout')).read_text()
  if output.count('WIRE ')!=50:raise RuntimeError('Missing original wire cases')
  if status=='FAIL':
   error=(out/(attempt+'-'+phase+'.stderr')).read_text()
   if 'SCALAR_CPP_TYPES_FAILED declared direct child admits a native parent view' not in error:raise RuntimeError('Unexpected full public failure')
  report=sql(attempt+'-'+phase+'-sql',attempt,phase in ['readback','scalars-readback'])
  if before is None:before=report
  elif before!=report:raise RuntimeError('Readback changed full scalar snapshot')
 command(attempt+'-corruption',[sys.executable,app/'test_checker.py',out/(attempt+'.sqlite'),app/'fixture.json',out/(attempt+'-controls')])
print('SCALAR_CPP_FINAL_QUALIFICATION_OK: public scalars PASS; full public FAIL retained; same-source corrected full PASS')
