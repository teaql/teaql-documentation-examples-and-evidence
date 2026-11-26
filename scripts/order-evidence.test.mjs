import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {checkOrderReport,expectedGraph,parseOrderReport,assertOrderSnapshots} from './order-evidence.mjs';
const base=new URL('../static/examples/order/',import.meta.url);
const fixture=JSON.parse(fs.readFileSync(new URL('fixture.json',base)));
const expected=JSON.parse(fs.readFileSync(new URL('expectations.json',base)));
const log=(name,value)=>'ORDER_CASE '+JSON.stringify({case:name,value});
test('rejects missing, duplicate and mismatched native case reports',()=>{
  assert.throws(()=>parseOrderReport('','draft-graph'));
  assert.throws(()=>parseOrderReport(log('draft-graph',[])+'\n'+log('draft-graph',[]),'draft-graph'));
  assert.throws(()=>parseOrderReport(log('note-null',null),'note-value'));
});
test('requires exact graph totals, versions and unchanged orders',()=>{
  const good=expectedGraph(fixture,true);checkOrderReport(log('draft-edit',good),'draft-edit',fixture,expected);
  for(const mutate of [x=>x.pop(),x=>x[0].items[0].quantity=2,x=>x[1].version=2,x=>x[0].totalMinor=3750]) {
    const bad=structuredClone(good);mutate(bad);assert.throws(()=>checkOrderReport(log('draft-edit',bad),'draft-edit',fixture,expected));
  }
});
test('preserves null versus empty text and only defaults loaded null',()=>{
  for(const [name,value,fallback] of [['note-value','Leave at reception','Leave at reception'],['note-null',null,'No note'],['note-empty','','']])
    checkOrderReport(log(name,{value,fallback}),name,fixture,expected);
  assert.throws(()=>checkOrderReport(log('note-empty',{value:'',fallback:'No note'}),'note-empty',fixture,expected));
});
test('accepts native NotLoaded diagnostics and rejects generic panics or wrong paths',()=>{
  const native={type:'TeaQLNotLoadedError',message:'orderNote was not selected'};
  const rust={type:'panic',message:'Coding Logic Bug access_path: [order_note] break_point: order_note missing_preload: [order_note] suggested_fix: select_order_note()'};
  for(const error of [native,rust])checkOrderReport(log('note-not-loaded',{eval:error,fallback:error}),'note-not-loaded',fixture,expected);
  for(const error of [{type:'panic',message:'order_note crash'},{...native,message:'name was not selected'},{...rust,message:'Coding Logic Bug order_note'}])
    assert.throws(()=>checkOrderReport(log('note-not-loaded',{eval:error,fallback:error}),'note-not-loaded',fixture,expected));
  assert.throws(()=>checkOrderReport(log('note-not-loaded',{eval:native,fallback:'No note'}),'note-not-loaded',fixture,expected));
});
test('invalid quantities require all four rejections with business reasons',()=>{
  const values=expected.invalidQuantities.map(quantity=>({quantity,rejected:true,reason:'Quantity must be an integer in [1, 100]'}));
  checkOrderReport(log('invalid-quantity',values),'invalid-quantity',fixture,expected);
  assert.throws(()=>checkOrderReport(log('invalid-quantity',values.slice(1)),'invalid-quantity',fixture,expected));
  values[0].reason='database locked';assert.throws(()=>checkOrderReport(log('invalid-quantity',values),'invalid-quantity',fixture,expected));
});
test('snapshot oracle rejects compensating changes, lost rows and timestamp pollution',()=>{
  const before={roots:[{id:1}],statuses:[{id:1001}],orders:[{id:1,order_number:'ORD-2026-1001',total_minor:3850,version:1,create_time:1,update_time:1},{id:2,order_number:'ORD-2026-1002',total_minor:3850,version:1,update_time:1}],
    items:[{id:1,customer_order:1,sku_code:'SKU-NOTEBOOK',quantity:2,line_total_minor:2500,product_name:'Notebook',version:1,create_time:1,update_time:1}]};
  const after=structuredClone(before);Object.assign(after.items[0],{product_name:'Notebook (concurrent winner)',version:2,update_time:2});
  assertOrderSnapshots(before,after,'rollback');
  for(const mutate of [x=>x.orders[0].version=2,x=>x.orders[1].update_time=2,x=>x.items[0].create_time=2,x=>x.items.pop()]) {
    const bad=structuredClone(after);mutate(bad);assert.throws(()=>assertOrderSnapshots(before,bad,'rollback'));
  }
  assert.throws(()=>assertOrderSnapshots(before,after,'unchanged'));
});
