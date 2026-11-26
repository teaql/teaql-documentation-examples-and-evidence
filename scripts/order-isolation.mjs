import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';
export const isolationBase=path.resolve(import.meta.dirname,'../static/examples/order/p2-isolation');
export const isolationCatalog=JSON.parse(fs.readFileSync(path.join(isolationBase,'scenario-catalog.json')));
export const isolationFixture=JSON.parse(fs.readFileSync(path.join(isolationBase,'fixture.json')));
export function resolveProbe(probe,seed){
 const root=key=>seed.roots.find(r=>r.tenant_key===key).id;
 const order=(tenant,buyer)=>seed.orders.find(o=>o.commerce_platform===root(tenant)&&o.buyer_reference===buyer&&o.order_number==='ORD-SHARED-001').id;
 const own=order('TENANT-A','BUYER-A'),other=order('TENANT-A','BUYER-B'),foreign=order('TENANT-B','BUYER-A');
 const item=id=>seed.items.find(i=>i.customer_order===id&&i.sku_code==='SKU-NOTEBOOK').id;
 const values={$ownOrder:own,$ownItem:item(own),$foreignBuyerOrder:other,$foreignBuyerItem:item(other),$foreignTenantOrder:foreign,$foreignTenantItem:item(foreign)};
 const visit=x=>typeof x==='string'&&x.startsWith('$')?(assert(Object.hasOwn(values,x)),values[x]):Array.isArray(x)?x.map(visit):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,visit(v)])):x;
 return visit(probe);
}
export function parseIsolation(log,phase){assert(log.includes('ORDER_OK phase='+phase));const rows=log.split(/\r?\n/).filter(l=>l.startsWith('ORDER_ISOLATION_RESULT '));assert.equal(rows.length,1);return JSON.parse(rows[0].slice(23));}
export function scopedResult(seed,token,request){
 const s=isolationFixture.sessions[token],root=seed.roots.find(r=>r.tenant_key===s.tenant).id;
 let orders=seed.orders.filter(o=>o.version>0&&o.commerce_platform===root&&o.buyer_reference===s.buyer).sort((a,b)=>a.id-b.id);
 if(request.orderId!==undefined)orders=orders.filter(o=>o.id===request.orderId);if(request.orderNumber!==undefined)orders=orders.filter(o=>o.order_number===request.orderNumber);
 if(request.op==='summary')return {code:'OK',...s,count:orders.length,amount:orders.length?orders.reduce((a,o)=>a+o.total_minor,0):null};
 return {code:'OK',...s,rows:orders.slice(0,request.limit??2).map(o=>({id:o.id,buyer:o.buyer_reference,orderNumber:o.order_number,note:o.order_note,totalMinor:o.total_minor,version:o.version,
  ...(request.op==='retained'?{}:{items:seed.items.filter(i=>i.version>0&&i.customer_order===o.id).sort((a,b)=>a.id-b.id).slice(0,3).filter(i=>request.op!=='items'||i.id===request.itemId).map(i=>({id:i.id,sku:i.sku_code,productName:i.product_name,version:i.version}))})})),total:orders.length};
}
export function expectedIsolationSnapshot(seed,after,step){const expected=structuredClone(seed);if(step.mutation){const m=step.mutation,row=expected[m.table].find(r=>r.id===m.id),actual=after[m.table].find(r=>r.id===m.id);row[m.field]=m.value;row.version++;assert(actual.update_time!==null);row.update_time=actual.update_time;}assert.deepEqual(after,expected,'Isolation operation changed unauthorized persisted fields');return expected;}
export function checkIsolationResult(result,seed,step){
 if(step.id==='cache-switch'){assert.equal(result.pages.length,4);for(const [n,token] of isolationCatalog.cacheActors.entries())assert.deepEqual(result.pages[n],{...scopedResult(seed,token,{op:'retained',limit:1}),plan:isolationCatalog.cachePlans[n]});return;}
 if(step.code!=='OK'){assert.deepEqual(result,{code:step.code});return;}
 if(step.mutation&&!step.readback){assert.deepEqual(result,{code:'OK',changed:true});return;}
 assert.deepEqual(result,scopedResult(seed,step.session,step.request));
}
export function checkIsolationSQL(log,step){
 assert(log.includes('ORDER_ISOLATION_BEGIN'));const text=log.slice(log.indexOf('ORDER_ISOLATION_BEGIN')).replaceAll('\\"','"');
 if(step.code!=='OK'&&step.code!=='NOT_FOUND'){assert(!/\bSELECT\b|\bUPDATE\b|\bINSERT\s+INTO\b|\bDELETE\s+FROM\b/i.test(text),'Guard rejection must occur before provider access');return;}
 const sql=text.match(/SELECT[^\n]+/gi)||[];const orders=sql.filter(s=>/FROM\s+["`]?customer_order_data/i.test(s));assert(orders.length,'Require actual scoped provider Order queries');
 for(const query of orders){
  if(/commerce_platform/i.test(query)&&/buyer_reference/i.test(query))continue;
  // A provider may reload authoritative state by ID after the admitted UPDATE.
  const m=step.mutation,table=m?.table==='orders'?'customer_order_data':'order_item_data';
  const write=text.search(new RegExp('UPDATE\\s+["`]?'+table,'i'));
  assert(m&&!step.readback&&m.table==='orders'&&write>=0&&text.indexOf(query)>write&&new RegExp('^SELECT \\* FROM customer_order_data WHERE id = '+m.id+'$','i').test(query.trim()),'Tenant and buyer predicates must reach every pre-mutation Order SELECT');
 }
 if(step.request?.op==='summary')assert(orders.some(q=>/COUNT\(/i.test(q)&&/SUM\(/i.test(q)),'Require actual provider aggregates');
 const writes=/\b(?:UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+["`]*(?:customer_order|order_item|commerce_platform)_data/i.test(text);
 if(step.mutation&&!step.readback){assert(writes);assert(text.includes('auditReason'));assert(text.includes(step.mutation.table==='orders'?'Edit own tenant and buyer Order note':'Edit own tenant and buyer Order item label'));}
 else assert(!writes,'Read/rejected request mutated storage');
}
export async function verifyOrderIsolation({language,dir,fixtures,command,launch,app,env,python}){
 const base=path.join(fixtures,'p2-isolation'),folder=fs.mkdtempSync(path.join(dir,'isolation-rounds-')),database=path.join(folder,'seed.sqlite'),checks=[],steps=[],errors=[];
 const native=async(name,phase,db=database,extra={})=>{const [exe,args]=launch(language,phase,db);const log=await command(`${language}-isolation-${name}-native`,exe,args,app,{...env,...extra,ORDER_DATABASE:db,ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${db}`:db});assert(log.includes('ORDER_OK phase='+phase));return log;};
 const oracle=async(name,phase,db=database,args=[])=>{const state=JSON.parse(await command(`${language}-isolation-${name}-database`,python,[path.join(base,'check_database.py'),db,phase,...args]));checks.push({phase:name,database:path.relative(dir,db),snapshot:state});return state;};
 let seed;
 try{await native('bootstrap','bootstrap');await oracle('bootstrap','bootstrap');const log=await native('seed','seed');assert(log.includes('Seed isolated tenant Order fixture')&&log.includes('auditReason'));seed=await oracle('seed','seed');fs.writeFileSync(path.join(folder,'baseline.json'),JSON.stringify(seed));}catch(e){return {status:'FAIL',passed:0,total:1,steps,checkpoints:checks,errors:[e.message]};}
 for(const template of [...isolationCatalog.probes,{id:'cache-switch',code:'OK',phase:'cache'}]){
  const step={...resolveProbe(template,seed),status:'FAIL'};steps.push(step);
  try{
   let db=database;
   if(step.mutation){db=path.join(folder,step.id+'.sqlite');await command(`${language}-isolation-${step.id}-clone`,python,['-c','import sqlite3,sys;from pathlib import Path;s=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True);t=sqlite3.connect(sys.argv[2]);s.backup(t);t.close();s.close()',database,db]);}
   const spec=path.join(folder,step.id+'-spec.json'),report=path.join(folder,step.id+'-result.json');fs.writeFileSync(spec,JSON.stringify(template.id==='cache-switch'?step:{...step,status:undefined}));
   const request=path.join(folder,step.id+'-request.json');if(step.request)fs.writeFileSync(request,JSON.stringify(step.request));
   const phase=step.phase??'request',log=await native(step.id,phase,db,{ORDER_REQUEST:request,ORDER_SESSION:step.session??''});step.result=parseIsolation(log,phase);checkIsolationResult(step.result,seed,step);checkIsolationSQL(log,step);fs.writeFileSync(report,JSON.stringify(step.result));
   step.after=await oracle(step.id,'check',db,[path.join(folder,'baseline.json'),spec,report]);expectedIsolationSnapshot(seed,step.after,step);
   if(step.mutation){const rb={...step,id:step.id+'-readback',request:{op:'detail',orderId:step.request.orderId},readback:true,status:undefined,result:undefined,after:undefined};const req=path.join(folder,rb.id+'-request.json'),sp=path.join(folder,rb.id+'-spec.json'),rp=path.join(folder,rb.id+'-result.json');fs.writeFileSync(req,JSON.stringify(rb.request));fs.writeFileSync(sp,JSON.stringify(rb));const read=await native(rb.id,'request',db,{ORDER_REQUEST:req,ORDER_SESSION:step.session});rb.result=parseIsolation(read,'request');checkIsolationResult(rb.result,step.after,rb);checkIsolationSQL(read,rb);fs.writeFileSync(rp,JSON.stringify(rb.result));rb.after=await oracle(rb.id,'check',db,[path.join(folder,'baseline.json'),sp,rp]);assert.deepEqual(rb.after,step.after);step.readback=rb;}
   step.status='PASS';
  }catch(e){step.error=e.message;errors.push(step.id+': '+e.message);}
 }
 return {status:errors.length?'FAIL':'PASS',passed:errors.length?0:1,total:1,cases:{'tenant-isolation':{status:errors.length?'FAIL':'PASS',steps}},checkpoints:checks,errors};
}
