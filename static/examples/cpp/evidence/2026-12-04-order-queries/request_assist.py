from pathlib import Path
import json,os,signal,subprocess
root=Path.cwd();out=root/'artifacts/cpp-alignment/order-queries';model=root/'.alignment/cache/order-reader/order/models/main.xml';helper=root/'.alignment/workspaces/teaql-agent-kit/skills/build-teaql-app/scripts/model_provenance.py';commands=[]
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
 commands.append(dict(name=name,args=args,exitCode=code));(out/'assist-commands.json').write_text(json.dumps(commands,indent=2)+'\n');print(name,code,flush=True)
 if code:raise SystemExit(code)
for action,entity in [('evaluate',''),('version',''),('query','customer_order'),('list-page','customer_order'),('expression','customer_order'),('query','order_status'),('query','order_item'),('query','customer_order.buyer_reference'),('query','customer_order.currency_code'),('query','customer_order.total_minor'),('query','customer_order.order_status'),('query','customer_order.order_item_list'),('query','order_status.customer_order_list'),('query','order_item.sku_code')]:
 name=(action+'-'+entity).rstrip('-')
 if action!='version':run(name+'-provenance',['python3',helper,'stamp','--input',model])
 route=action if action in ['evaluate','version'] else f'cpp-assist-{action}/{entity}'
 args=['cargo-teaql','--endpoint-prefix','https://api.teaql.io/latest/']
 if action!='version':args+=['--input',model]
 run(name,args+[route])
