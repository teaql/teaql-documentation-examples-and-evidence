import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {parseOrderReport} from './order-evidence.mjs';
const base=path.resolve(import.meta.dirname,'../static/examples/order/p2-pages');
export const pagesCatalog=JSON.parse(fs.readFileSync(path.join(base,'scenario-catalog.json')));
export const pageCases=pagesCatalog.cases.map(c=>c.id);
export const boundedSteps=pagesCatalog.bounded,exportSteps=pagesCatalog.exports;
export function pageRows(snapshot,buyer,offset,limit,sort,preview=false) {
  let rows=snapshot.orders.filter(o=>o.version>0&&o.buyer_reference===buyer);
  rows.sort(sort==='composite'?(a,b)=>a.total_minor-b.total_minor||a.id-b.id:sort==='desc'?(a,b)=>b.id-a.id:(a,b)=>a.id-b.id);
  return {total:rows.length,rows:rows.slice(offset,offset+limit).map(o=>({id:o.id,orderNumber:o.order_number,buyer:o.buyer_reference,totalMinor:o.total_minor,version:o.version,
    ...(preview?{items:snapshot.items.filter(i=>i.version>0&&i.customer_order===o.id).sort((a,b)=>a.sku_code.localeCompare(b.sku_code)||a.id-b.id).slice(0,1).map(i=>({id:i.id,sku:i.sku_code,lineTotalMinor:i.line_total_minor,version:i.version}))}:{})}))};
}
export function checkBounded(result,snapshot,step) {
  if(step.invalid)assert.deepEqual(result,{rejected:true,reason:'Page bounds must be offset >= 0 and limit in [1, 3]'});
  else assert.deepEqual(result,{offset:step.offset,limit:step.limit,buyer:step.buyer,...pageRows(snapshot,step.buyer,step.offset,step.limit,'composite',true)});
}
export function checkExport(result,snapshot,step) {
  assert.equal(result.mode,step.mode);assert.equal(result.pages.length,step.offsets.length);
  const plans=[];
  for(const [index,offset] of step.offsets.entries()) {
    const buyer=step.mode==='predicate'&&index===1?'BUYER-CONTROL':'BUYER-EXPORT';
    let plan=offset===0?'OFFSET_FALLBACK:FIRST_PAGE':
      (step.mode==='miss'&&index===0)||(step.mode==='predicate'&&index===1)||offset===9?'OFFSET_FALLBACK:CACHE_MISS':'CURSOR_SEEK';
    if(step.mode==='composite') {
      // Native planners report the same unsupported composite shape at different stages.
      const reasons=['ORDER_NOT_SINGLE','ORDER_NOT_SEEKABLE_ID','UNSUPPORTED_QUERY_SHAPE',...(offset===0?['FIRST_PAGE']:[])];
      plan=result.pages[index].plan;assert(reasons.map(r=>'OFFSET_FALLBACK:'+r).includes(plan),'Composite sort must visibly fall back');
    }
    assert.deepEqual(result.pages[index],{offset,buyer,...pageRows(snapshot,buyer,offset,3,step.mode),plan});plans.push(plan);
  }
  assert.equal(result.fallbackCount,plans.filter(p=>p.startsWith('OFFSET_FALLBACK:')).length);
  assert.equal(result.seekCount,plans.filter(p=>p==='CURSOR_SEEK').length);
  if(['asc','desc'].includes(step.mode)) {
    const ids=result.pages.flatMap(p=>p.rows.map(o=>o.id));assert.equal(new Set(ids).size,ids.length);
    assert.deepEqual(ids,pageRows(snapshot,'BUYER-EXPORT',0,100,step.mode).rows.map(o=>o.id));
  }
}
export function checkPageLog(log,kind,step,result) {
  const text=log.slice(log.indexOf('ORDER_PAGES_BEGIN')).replaceAll('\\"','"');
  assert(log.includes('ORDER_PAGES_BEGIN'));
  assert(!/\b(?:UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+["`]*(?:customer_order|order_item)_data/i.test(text),'Read-only scenario performed a mutation');
  if(kind==='bounded'&&step.invalid)assert(!/\bFROM\s+["`]?customer_order_data/i.test(text),'Invalid bounds executed an order query');
  else {assert(/count\s*\(/i.test(text),'Exact total needs a provider count');assert(log.includes('Read bounded Order pages')||log.includes('Export Order pages'));}
  if(kind==='export')for(const [index,page] of result.pages.entries()) {
    const segment=text.split(`ORDER_EXPORT_PAGE ${index}\n`)[1]?.split('ORDER_EXPORT_PAGE ')[0];assert(segment,'Missing per-page SQL marker');
    assert(/count\s*\(/i.test(segment),'Each exported page must retain an exact filtered total');
    if(page.plan==='CURSOR_SEEK')assert(/\bid["`]?\s*[<>]\s*(?:\?|:|\$|['"]?[0-9])/i.test(segment),'Cursor observation needs ID-boundary SQL');
  }
}
export async function verifyOrderPages({language,dir,fixtures,command,launch,app,env,python}) {
  const folder=fs.mkdtempSync(path.join(dir,'pages-rounds-')),database=path.join(folder,'expanded.sqlite');
  const fixture=path.join(fixtures,'p2-pages/fixture.json');
  const cases=Object.fromEntries(pageCases.map(c=>[c,{status:'FAIL',steps:[]}])),checkpoints=[],errors=[];
  const native=async(name,phase,extra={})=>{
    const [exe,args]=launch(language,phase,database);
    const log=await command(`${language}-pages-${name}-native`,exe,args,app,{...env,...extra,ORDER_DATABASE:database,ORDER_FIXTURE:fixture,ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${database}`:database});
    assert(log.includes(`ORDER_OK phase=${phase}`));return log;
  };
  const snapshot=async(name,phase)=>{
    const state=JSON.parse(await command(`${language}-pages-${name}-database`,python,[path.join(fixtures,'check_database.py'),database,phase,fixture]));
    checkpoints.push({phase:'pages/'+name,database:path.relative(dir,database),snapshot:state});return state;
  };
  let seed;
  try {
    await native('bootstrap','bootstrap');await snapshot('bootstrap','bootstrap');
    const log=await native('seed','seed');assert(log.includes('Seed the Order workflow fixture')&&log.includes('auditReason'));
    seed=await snapshot('seed','seed');
  } catch(error) {errors.push(error.message);return {cases,checkpoints,errors};}
  for(const [kind,id,steps] of [['bounded','order-list',boundedSteps],['export','continuous-pages',exportSteps]]) {
    for(const step of steps) {
      const name=kind+'-'+step.id,entry={...step,status:'FAIL'};cases[id].steps.push(entry);
      try {
        const phase='pages-'+kind,extra=kind==='bounded'?{ORDER_PAGE_OFFSET:String(step.offset),ORDER_PAGE_LIMIT:String(step.limit),ORDER_PAGE_BUYER:step.buyer}:{ORDER_EXPORT_MODE:step.mode};
        const log=await native(name,phase,extra);entry.result=parseOrderReport(log,phase);
        (kind==='bounded'?checkBounded:checkExport)(entry.result,seed,step);checkPageLog(log,kind,step,entry.result);
        const reportFile=path.join(folder,name+'-result.json'),specFile=path.join(folder,name+'-spec.json');
        fs.writeFileSync(reportFile,JSON.stringify(entry.result));fs.writeFileSync(specFile,JSON.stringify({kind,...step}));
        const verified=await command(`${language}-pages-${name}-oracle`,python,[path.join(fixtures,'p2-pages/check_page.py'),database,specFile,reportFile]);
        assert.equal(verified.trim(),'ORDER_PAGE_ORACLE_OK');
        entry.after=await snapshot(name,'seed');assert.deepEqual(entry.after,seed,'Read changed expanded fixture');entry.status='PASS';
      } catch(error) {entry.error=error.message;errors.push(`${name}: ${error.message}`);}
    }
    if(cases[id].steps.every(s=>s.status==='PASS'))cases[id].status='PASS';
  }
  return {cases,checkpoints,errors};
}
