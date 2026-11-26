import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {parseOrderReport} from './order-evidence.mjs';
export const completionCases=['explicit-item-removal','state-transitions'];
export const completionAudits={omission:'Edit Order note without replacing its item collection',remove:'Remove Order line and recompute total atomically',winner:'Advance Order item before stale deletion probe',transition:'Apply an allowed Order status transition'};
export const stateSteps=[
  {id:'draft-repeat',target:'ORD-2026-1001',to:1001},
  {id:'confirm',target:'ORD-2026-1001',to:1002,commit:true},
  {id:'confirmed-repeat',target:'ORD-2026-1001',to:1002},
  {id:'revert',target:'ORD-2026-1001',to:1001},
  {id:'confirmed-edit',edit:true},
  {id:'cancel',target:'ORD-2026-1001',to:1003,commit:true},
  {id:'cancelled-edit',edit:true},
  {id:'cancelled-confirm',target:'ORD-2026-1001',to:1002},
  {id:'cancelled-draft',target:'ORD-2026-1001',to:1001},
  {id:'cancelled-repeat',target:'ORD-2026-1001',to:1003},
  {id:'direct-cancel',target:'ORD-2026-1002',to:1003,commit:true},
  {id:'unknown-target',target:'ORD-2026-1003',to:9999},
];
export function assertCompletionSnapshot(before,after,plan) {
  const expected=structuredClone(before),kind=plan.kind;
  assert(['unchanged','omission','remove','remove-conflict','transition'].includes(kind));
  const changed=(group,row)=>{const actual=after[group].find(r=>r.id===row.id);assert(actual&&actual.update_time!==null);row.update_time=actual.update_time;};
  if(['omission','remove','remove-conflict'].includes(kind)) {
    const order=expected.orders.find(o=>o.order_number==='ORD-2026-1001');assert.equal(order.version,1);assert.equal(order.total_minor,3850);assert.equal(order.order_status,1001);
    if(kind==='omission') {Object.assign(order,{order_note:'Edited through an item preview',version:2});changed('orders',order);}
    else {
      const item=expected.items.find(i=>i.customer_order===order.id&&i.sku_code==='SKU-PEN');assert.equal(item.version,1);
      if(kind==='remove') {Object.assign(order,{total_minor:2500,version:2});item.version=-2;changed('orders',order);}
      else Object.assign(item,{product_name:'Pen (concurrent winner)',version:2});
      changed('items',item);
    }
  } else if(kind==='transition') {
    const order=expected.orders.find(o=>o.order_number===plan.target);assert(order);
    assert([[1001,1002],[1001,1003],[1002,1003]].some(([from,to])=>from===order.order_status&&to===plan.to));
    Object.assign(order,{order_status:plan.to,version:order.version+1});changed('orders',order);
  }
  assert.deepEqual(after,expected,'Unexpected persistence outside the accepted operation');
  for(const order of after.orders)assert.equal(order.total_minor,after.items.filter(i=>i.customer_order===order.id&&i.version>0).reduce((total,i)=>total+i.line_total_minor,0));
}
export function expectedCompleteRead(snapshot) {
  const orders=[...snapshot.orders].sort((a,b)=>a.order_number.localeCompare(b.order_number));
  return {graph:orders.map(o=>({orderNumber:o.order_number,totalMinor:o.total_minor,note:o.order_note,version:o.version,
    items:snapshot.items.filter(i=>i.customer_order===o.id&&i.version>0).sort((a,b)=>a.sku_code.localeCompare(b.sku_code)).map(i=>({sku:i.sku_code,productName:i.product_name,quantity:i.quantity,unitPriceMinor:i.unit_price_minor,lineTotalMinor:i.line_total_minor,version:i.version}))})),
    states:orders.map(o=>({orderNumber:o.order_number,statusId:o.order_status,version:o.version})),
    deleted:snapshot.items.filter(i=>i.version<0&&i.sku_code==='SKU-PEN').map(i=>({sku:i.sku_code,version:i.version}))};
}
export function checkTransitionResult(result,before,step) {
  if(step.edit) {assert.deepEqual(result,{rejected:true,reason:'Only DRAFT orders can be edited'});return;}
  const order=before.orders.find(o=>o.order_number===step.target);
  assert.deepEqual(result,{target:step.target,from:order.order_status,to:step.to,observedVersion:order.version,
    outcome:step.commit?'committed':'rejected',reason:step.commit?'':'Transition not allowed'});
}
export function assertRemovalConflict(result,log) {
  assert.equal(result.rejected,true);assert.match(result.reason,/ConcurrentModifyException|version|optimistic|conflict|stale|authoritative persisted state/i);
  assert(!/busy|locked|timeout/i.test(result.reason),'Contention is not a stale-deletion conflict');
  const text=log.slice(log.indexOf('ORDER_REMOVAL_ATTEMPT')).replaceAll('\\"','"');
  const root=text.search(/UPDATE\s+["`]?customer_order_data["`]?\s/i),child=text.search(/UPDATE\s+["`]?order_item_data["`]?\s/i);
  assert(root>=0&&child>root,'Must update order before stale item deletion fails');
}
const write=(file,value)=>fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');
export async function verifyOrderCompletion({language,dir,fixtures,seeded,database,command,launch,app,env,python}) {
  const cases={},checkpoints=[],errors=[],folder=fs.mkdtempSync(path.join(dir,'complete-rounds-'));
  const clone=async name=>{
    const db=path.join(folder,name+'.sqlite');
    await command(`${language}-complete-${name}-clone`,python,['-c','import sqlite3,sys; from pathlib import Path; source=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True); target=sqlite3.connect(sys.argv[2]); source.backup(target); target.close(); source.close()',database,db]);return db;
  };
  const native=async(name,phase,db,extra={})=>{
    const [exe,args]=launch(language,phase,db);const log=await command(`${language}-complete-${name}-native`,exe,args,app,{...env,...extra,ORDER_DATABASE:db,ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${db}`:db});
    assert(log.includes(`ORDER_OK phase=${phase}`));return {log,result:parseOrderReport(log,phase)};
  };
  const snapshot=async(name,db,before,plan)=>{
    const b=path.join(folder,name+'-before.json'),p=path.join(folder,name+'-plan.json');write(b,before);write(p,plan);
    const state=JSON.parse(await command(`${language}-complete-${name}-database`,python,[path.join(fixtures,'p1-complete/check_database.py'),db,b,p]));
    assertCompletionSnapshot(before,state,plan);checkpoints.push({phase:'complete/'+name,database:path.relative(dir,db),snapshot:state});return state;
  };
  const readback=async(name,db,after)=>{
    const {result}=await native(name+'-read','complete-read',db);assert.deepEqual(result,expectedCompleteRead(after));
    const afterRead=await snapshot(name+'-readback',db,after,{kind:'unchanged'});return {readback:result,afterRead};
  };
  const removal=cases['explicit-item-removal']={status:'FAIL',controls:[]};
  for(const [name,phase,kind] of [['omission','omission-probe','omission'],['remove','remove-line','remove'],['remove-conflict','remove-conflict','remove-conflict']]) {
    const entry={name,status:'FAIL'};removal.controls.push(entry);
    try {
      const db=await clone(name);entry.database=path.relative(dir,db);entry.before=await snapshot(name+'-before',db,seeded,{kind:'unchanged'});
      const {log,result}=await native(name,phase,db);entry.result=result;
      const audit=kind==='omission'?completionAudits.omission:completionAudits.remove;assert(log.includes(audit)&&log.includes('auditReason'));
      if(kind==='omission')assert.deepEqual(result,{previewCount:1});
      else if(kind==='remove')assert.deepEqual(result,{removed:'SKU-PEN'});
      else {assertRemovalConflict(result,log);assert(log.includes(completionAudits.winner));}
      entry.after=await snapshot(name+'-after',db,seeded,{kind});Object.assign(entry,await readback(name,db,entry.after));entry.status='PASS';
    } catch(error) {entry.error=error.message;errors.push(`${name}: ${error.message}`);}
  }
  if(removal.controls.every(c=>c.status==='PASS'))removal.status='PASS';
  const states=cases['state-transitions']={status:'FAIL',steps:[]};
  try {
    const db=await clone('states');states.database=path.relative(dir,db);let current=states.before=await snapshot('states-before',db,seeded,{kind:'unchanged'});
    for(const step of stateSteps) {
      const entry={...step,before:current,status:'FAIL'};states.steps.push(entry);
      const name='state-'+step.id,phase=step.edit?'guard-edit':'transition';
      const {log,result}=await native(name,phase,db,step.edit?{}:{ORDER_TARGET:step.target,ORDER_NEXT_STATUS:String(step.to)});
      entry.result=result;checkTransitionResult(result,current,step);
      if(step.commit)assert(log.includes(completionAudits.transition)&&log.includes('auditReason'));
      else assert(!/UPDATE\s+["`]?customer_order_data["`]?\s|UPDATE\s+["`]?order_item_data["`]?\s/i.test(log.replaceAll('\\"','"')),'Rejected business operation must not write');
      entry.after=await snapshot(name+'-after',db,current,step.commit?{kind:'transition',target:step.target,to:step.to}:{kind:'unchanged'});
      Object.assign(entry,await readback(name,db,entry.after));current=entry.after;entry.status='PASS';
    }
    states.status='PASS';
  } catch(error) {states.error=error.message;errors.push(`state-transitions: ${error.message}`);}
  return {cases,checkpoints,errors};
}
