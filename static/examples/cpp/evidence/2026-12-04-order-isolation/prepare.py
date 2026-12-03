from pathlib import Path
import os,signal,subprocess,json
r=Path.cwd();out=r/'artifacts/cpp-alignment/order-isolation';model=r/'.alignment/cache/order-isolation/models/main.xml';app=r/'.alignment/cache/order-isolation/workspace';helper=r/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py';commands=[]
def run(name,args):
 args=list(map(str,args))
 with (out/(name+'.stdout')).open('xb') as stdout,(out/(name+'.stderr')).open('xb') as stderr:
  child=subprocess.Popen(args,stdout=stdout,stderr=stderr,start_new_session=True)
  try:code=child.wait(timeout=600)
  except subprocess.TimeoutExpired:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   code=124
 commands.append(dict(name=name,args=args,exitCode=code));(out/'prepare-commands.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,code,flush=True)
 if code:raise SystemExit(code)
for name,route,extra in [('evaluate','evaluate',[]),('generate','cpp-app-console',['--output',app]),('customer_order-query','cpp-assist-query/customer_order',[]),('customer_order-write','cpp-assist-write/customer_order',[]),('commerce_platform-query','cpp-assist-query/commerce_platform',[]),('commerce_platform-write','cpp-assist-write/commerce_platform',[]),('commerce_platform-tenant_key','cpp-assist-query/commerce_platform.tenant_key',[]),('customer_order-commerce_platform','cpp-assist-query/customer_order.commerce_platform',[]),('order_item-write','cpp-assist-write/order_item',[])]:
 run(name+'-provenance',['python3',helper,'stamp','--input',model]);run(name,['cargo-teaql','--input',model,'--endpoint-prefix','https://api.teaql.io/latest/',route]+extra)
