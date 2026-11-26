import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {parseOrderReport} from './order-evidence.mjs';
export const insightsCatalog=JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname,'../static/examples/order/p2-insights/scenario-catalog.json')));
export const insightCases=insightsCatalog.cases.map(c=>c.id),retainedSteps=insightsCatalog.retained,summarySteps=insightsCatalog.summaries;
export function matching(snapshot,buyer,currency,minimum=0){return snapshot.orders.filter(o=>o.version>0&&o.buyer_reference===buyer&&o.currency_code===currency&&o.total_minor>=minimum);}
export function rowsFor(snapshot,orders,preview=false){return orders.map(o=>({id:o.id,orderNumber:o.order_number,buyer:o.buyer_reference,totalMinor:o.total_minor,version:o.version,...(preview?{items:snapshot.items.filter(i=>i.version>0&&i.customer_order===o.id).sort((a,b)=>a.sku_code.localeCompare(b.sku_code)||a.id-b.id).slice(0,1).map(i=>({id:i.id,sku:i.sku_code,lineTotalMinor:i.line_total_minor,version:i.version}))}:{})}));}
export function retainedOrders(snapshot,buyer){return matching(snapshot,buyer,'USD').sort((a,b)=>a.total_minor-b.total_minor||a.id-b.id);}
export function checkRetained(result,snapshot,step){
 assert.equal(result.mode,step.id);assert.equal(result.pages.length,step.offsets.length);
 for(const [n,offset] of step.offsets.entries()){
  const buyer=step.id==='empty'?'BUYER-MISSING':step.id==='isolation'&&n===1?'BUYER-CONTROL':'BUYER-EXPORT';const orders=retainedOrders(snapshot,buyer);
  assert.deepEqual(result.pages[n],{offset,buyer,currency:'USD',rows:rowsFor(snapshot,orders.slice(offset,offset+3)),total:orders.length,plan:step.plans[n],observedCount:step.id==='overflow'?5:orders.length});
 }
 const events=result.events;assert(Array.isArray(events));assert(events.every(e=>['get','put','invalidate','wait','obtain','obtain-start'].includes(e.op)));
 const puts=events.filter(e=>e.op==='put'),reads=events.filter(e=>['get','obtain','obtain-start'].includes(e.op));assert(reads.length>=step.offsets.length,'Need real store reads');
 const expectedPuts={jumps:1,empty:1,overflow:0,isolation:2,expiry:2,invalidate:2}[step.id];assert.equal(puts.length,expectedPuts,'Retained set construction count');
 const keys=new Set(reads.map(e=>e.key));assert.equal(keys.size,step.id==='isolation'?2:1,'Retained query identity isolation');assert([...keys].every(k=>typeof k==='string'&&k.length>0));
 for(const [i,event] of puts.entries())assert.deepEqual(event.ids,retainedOrders(snapshot,step.id==='empty'?'BUYER-MISSING':step.id==='isolation'&&i===1?'BUYER-CONTROL':'BUYER-EXPORT').map(o=>o.id));
 assert(puts.every(e=>keys.has(e.key)));const hits=events.filter(e=>e.hit===true);assert(hits.length>=step.plans.filter(p=>p==='ID_SET_HIT').length,'Hits require actual store evidence');
 const invalidations=events.filter(e=>e.op==='invalidate'),waits=events.filter(e=>e.op==='wait');assert.equal(invalidations.length,step.id==='invalidate'?1:0);assert.equal(waits.length,step.id==='expiry'?1:0);
 if(step.id==='invalidate'){assert.equal(invalidations[0].key,puts[0].key);assert.equal(puts[1].key,puts[0].key);assert(events.indexOf(invalidations[0])>events.indexOf(puts[0])&&events.indexOf(invalidations[0])<events.indexOf(puts[1]));}
 if(step.id==='expiry'){assert(waits[0].elapsedMs>=1200,'TTL expiry must use real elapsed time');assert.equal(puts[0].key,puts[1].key);assert(events.indexOf(waits[0])>events.indexOf(puts[0])&&events.indexOf(waits[0])<events.indexOf(puts[1]));}
}
export function summaryExpected(snapshot,step){
 const orders=matching(snapshot,step.buyer,step.currency,step.minimum).sort((a,b)=>a.id-b.id);const groups=[];const allBuckets={},matchedBuckets={};
 for(const status of snapshot.statuses){const group=orders.filter(o=>o.order_status===status.id);allBuckets[status.code]=group.length;if(group.length){matchedBuckets[status.code]=group.length;groups.push({statusId:status.id,count:group.length,totalMinor:group.reduce((n,o)=>n+o.total_minor,0)});}}
 return {buyer:step.buyer,currency:step.currency,minimum:step.minimum,groups,summary:[{count:orders.length,totalMinor:orders.length?orders.reduce((n,o)=>n+o.total_minor,0):null}],allBuckets,matchedBuckets,rows:rowsFor(snapshot,orders.slice(0,3),true),total:orders.length};
}
export function checkSummary(result,snapshot,step){const actual=structuredClone(result);actual.groups.sort((a,b)=>a.statusId-b.statusId);assert.deepEqual(actual,summaryExpected(snapshot,step));}
export function checkInsightLog(log,kind,step,result){
 assert(log.includes('ORDER_INSIGHTS_BEGIN'));const text=log.slice(log.indexOf('ORDER_INSIGHTS_BEGIN')).replaceAll('\\"','"');
 assert(!/\b(?:UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+["`]*(?:customer_order|order_item)_data/i.test(text),'Read scenario mutated storage');
 if(kind==='retained'){
  for(const [n,p] of result.pages.entries()){
   const sql=text.split(`ORDER_RETAINED_PAGE ${n}\n`)[1]?.split('ORDER_RETAINED_PAGE ')[0];assert(sql!==undefined,'Missing page SQL marker');
   if(p.plan==='ID_SET_HIT'&&p.rows.length)assert(/\bid["`]?\s+IN\s*\(/i.test(sql),'Retained hit must fetch by retained identities');
   if(p.plan==='ID_SET_FALLBACK_LIMIT_EXCEEDED')assert(/SELECT\s+COUNT\(/i.test(sql),'Overflow total requires an actual exact provider count');
  }
 }else{const sums=text.match(/SELECT[^\n]*SUM\(/gi)||[];assert(sums.length>=2,'Summary must contain provider sums');assert(/GROUP\s+BY/i.test(text));assert(/buyer_reference/i.test(text)&&/currency_code/i.test(text)&&/total_minor/i.test(text));}
}
export async function verifyOrderInsights({language,dir,fixtures,command,launch,app,env,python}){
 const folder=fs.mkdtempSync(path.join(dir,'insights-rounds-')),database=path.join(folder,'insights.sqlite'),fixture=path.join(fixtures,'p2-insights/fixture.json');
 const cases=Object.fromEntries(insightCases.map(c=>[c,{status:'FAIL',steps:[]}])),checkpoints=[],errors=[];
 const native=async(name,phase,extra={})=>{const [exe,args]=launch(language,phase,database);const log=await command(`${language}-insights-${name}-native`,exe,args,app,{...env,...extra,ORDER_DATABASE:database,ORDER_FIXTURE:fixture,ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${database}`:database});assert(log.includes(`ORDER_OK phase=${phase}`));return log;};
 const snapshot=async(name,phase)=>{const state=JSON.parse(await command(`${language}-insights-${name}-database`,python,[path.join(fixtures,'p2-insights/check_database.py'),database,phase,fixture]));checkpoints.push({phase:'insights/'+name,database:path.relative(dir,database),snapshot:state});return state;};
 let seed;try{await native('bootstrap','bootstrap');await snapshot('bootstrap','bootstrap');const log=await native('seed','seed');assert(log.includes('Seed the Order workflow fixture')&&log.includes('auditReason'));seed=await snapshot('seed','seed');}catch(error){errors.push(error.message);return {cases,checkpoints,errors};}
 for(const [kind,id,steps,check] of [['retained','retained-id-pages',retainedSteps,checkRetained],['summary','order-analytics',summarySteps,checkSummary]]){
  for(const step of steps){const name=kind+'-'+step.id,entry={...step,status:'FAIL'};cases[id].steps.push(entry);
   try{
    const phase='insights-'+kind,extra=kind==='retained'?{ORDER_RETAINED_MODE:step.id}:{ORDER_SUMMARY_BUYER:step.buyer,ORDER_SUMMARY_CURRENCY:step.currency,ORDER_SUMMARY_MINIMUM:String(step.minimum)};
    const log=await native(name,phase,extra);entry.result=parseOrderReport(log,phase);check(entry.result,seed,step);checkInsightLog(log,kind,step,entry.result);
    const report=path.join(folder,name+'-result.json'),spec=path.join(folder,name+'-spec.json');fs.writeFileSync(report,JSON.stringify(entry.result));fs.writeFileSync(spec,JSON.stringify({kind,...step}));
    const verified=await command(`${language}-insights-${name}-oracle`,python,[path.join(fixtures,'p2-insights/check_insights.py'),database,spec,report]);assert.equal(verified.trim(),'ORDER_INSIGHTS_ORACLE_OK');
    entry.after=await snapshot(name,'seed');assert.deepEqual(entry.after,seed);entry.status='PASS';
   }catch(error){entry.error=error.message;errors.push(`${name}: ${error.message}`);}
  }
  if(cases[id].steps.every(s=>s.status==='PASS'))cases[id].status='PASS';
 }
 return {cases,checkpoints,errors};
}
