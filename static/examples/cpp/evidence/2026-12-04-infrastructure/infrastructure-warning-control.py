from pathlib import Path
import hashlib,json,os,shlex,signal,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/infrastructure';build=root/'.alignment/cache/native-runner/school/workspace/build'
lines=subprocess.check_output(['ninja','-C',str(build),'-t','commands','teaql_infrastructure'],text=True).splitlines()
source=str(out/'main.cpp');line=next(line for line in lines if source in line and ' -c ' in line);tokens=shlex.split(line);clean=[];i=0
while i<len(tokens):
 t=tokens[i]
 if t in ['-o','-MF','-MT','-MQ']:
  i+=2;continue
 if t in ['-MD','-MMD','-c']:
  i+=1;continue
 if t==source:
  i+=1;continue
 clean.append(t);i+=1
if '-Werror=dangling-gsl' not in clean:raise RuntimeError('Missing actual warning error gate')
records=[]
for name,file,expected in [('v2-dangling-view',out/'main-v2.cpp',1),('v3-owning-carrier',out/'main-v3.cpp',0)]:
 args=[*clean,'-fsyntax-only',str(file)]
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  p=subprocess.Popen(args,cwd=build,stdout=stdout,stderr=stderr,start_new_session=True)
  try:code=p.wait(timeout=180)
  except subprocess.TimeoutExpired:
   os.killpg(p.pid,signal.SIGTERM)
   try:p.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
   code=124
 records.append(dict(name=name,args=args,exitCode=code,sourceSha256=hashlib.sha256(file.read_bytes()).hexdigest()));(out/'warning-gate-controls.json').write_text(json.dumps(records,indent=2)+'\n')
 if code!=expected:raise RuntimeError((name,code))
 print(name,'EXPECTED_EXIT',code,flush=True)
if '-Werror,-Wdangling-gsl' not in (out/'v2-dangling-view.stderr').read_text():raise RuntimeError('Wrong negative diagnostic')
print('DANGLING_CARRIER_GATE_RED_GREEN PASS',flush=True)
