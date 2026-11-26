import assert from "node:assert/strict";
import fs from "node:fs";
import {UserContext} from "teaql-ts";
import {SQLiteTeaQLClient} from "teaql-ts/sql/sqlite";
import {GENERATED_RUNTIME_MODULE} from "./runtime-module";
import {Q} from "./generated/Q";
import {E} from "./generated/E";

const SEED = "Seed the Order workflow fixture";
const EDIT = "Edit draft Order quantity and totals atomically";
const report = (name: string, value: unknown) => console.log("ORDER_CASE " + JSON.stringify({case:name,value}));
function required<T>(value:T|null|undefined):T { assert(value!==null && value!==undefined,"Required loaded value"); return value; }
interface Item { sku_code:string; product_name:string; quantity:number; unit_price_minor:number; line_total_minor:number }
interface Order { order_status:string; order_number:string; buyer_reference:string; currency_code:string; total_minor:number; order_note:string|null; items:Item[] }

async function load(context:UserContext) {
  const rows=await Q.customerOrders().withOrderNumberIs("ORD-2026-1001")
    .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(101)).limit(2)
    .comment("Load full draft order and complete bounded items").purpose("Validate and edit one draft order").executeForList(context);
  assert.equal(rows.length,1); const order=rows[0]; assert.equal(Number(E.customerOrder(order).orderStatusId().eval()),1001,"Only DRAFT orders can be edited"); assert(order.orderItemList().length<=100,"Order item limit exceeded"); return order;
}
async function graph(context:UserContext) {
  const orders=await Q.customerOrders().orderByOrderNumberAscending().orderByIdAscending()
    .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(101)).limit(10)
    .comment("Read bounded orders with full item graphs").purpose("Verify persisted Order workflow results").executeForList(context);
  return orders.map(order=>({orderNumber:E.customerOrder(order).orderNumber().eval(),
    totalMinor:E.customerOrder(order).totalMinor().eval(),note:E.customerOrder(order).orderNote().eval()??null,
    version:E.customerOrder(order).version().eval(),items:order.orderItemList().map(item=>({
      sku:E.orderItem(item).skuCode().eval(),productName:E.orderItem(item).productName().eval(),
      quantity:E.orderItem(item).quantity().eval(),unitPriceMinor:E.orderItem(item).unitPriceMinor().eval(),
      lineTotalMinor:E.orderItem(item).lineTotalMinor().eval(),version:E.orderItem(item).version().eval()}))}));
}
async function edit(context:UserContext,quantity:number,rollback=false) {
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>100) throw new RangeError("Quantity must be an integer in [1, 100]");
  const order=await load(context); assert.equal(E.customerOrder(order).currencyCode().eval(),"USD");
  const items=order.orderItemList();
  const matches=items.filter(item=>E.orderItem(item).skuCode().eval()==="SKU-NOTEBOOK"); assert.equal(matches.length,1);
  const changed=matches[0]; let total=0;
  for(const item of items) {
    const price=required(E.orderItem(item).unitPriceMinor().eval()), units=required(E.orderItem(item).quantity().eval());
    assert(Number.isSafeInteger(price)&&price>=0&&price<=100000&&Number.isSafeInteger(units)&&units>=1&&units<=100);
    assert.equal(E.orderItem(item).lineTotalMinor().eval(),units*price);
    total+=(item===changed?quantity:units)*price;
  }
  assert(Number.isSafeInteger(total)&&total<=1000000000);
  if(rollback) {
    const winner=required(await Q.orderItems().withIdIs(required(E.orderItem(changed).id().eval())).limit(2)
      .comment("Load independent item revision").purpose("Probe atomic rollback on stale child").executeForOne(context));
    winner.updateProductName("Notebook (concurrent winner)");
    await winner.auditAs("Advance Order item before stale graph probe").save(context);
  }
  changed.updateQuantity(quantity); changed.updateLineTotalMinor(quantity*required(E.orderItem(changed).unitPriceMinor().eval()));
  order.updateTotalMinor(total); console.log("ORDER_GRAPH_ATTEMPT");
  await order.auditAs(EDIT).save(context);
}
function missing(expression:()=>unknown) {
  try { expression(); } catch(error) { assert(error instanceof Error); return {type:error.name,message:String(error)}; }
  throw new Error("NotLoaded expression unexpectedly succeeded");
}
async function completeRead(context:UserContext) {
  const orders=await Q.customerOrders().orderByOrderNumberAscending().orderByIdAscending().limit(10)
    .comment("Read authoritative Order states").purpose("Verify transition persistence after restart").executeForList(context);
  const deleted=await Q.orderItems().deletedRowsOnly().withSkuCodeIs("SKU-PEN").limit(10)
    .comment("Read retained deleted Order lines").purpose("Verify explicit soft deletion after restart").executeForList(context);
  return {graph:await graph(context),states:orders.map(o=>({orderNumber:E.customerOrder(o).orderNumber().eval(),statusId:Number(E.customerOrder(o).orderStatusId().eval()),version:E.customerOrder(o).version().eval()})),
    deleted:deleted.map(i=>({sku:E.orderItem(i).skuCode().eval(),version:E.orderItem(i).version().eval()}))};
}
async function omitPreview(context:UserContext) {
  const rows=await Q.customerOrders().withOrderNumberIs("ORD-2026-1001")
    .selectOrderItemListWith(Q.orderItems().withSkuCodeIs("SKU-NOTEBOOK").limit(2)).limit(2)
    .comment("Load complete scalars with a filtered item preview").purpose("Prove omitted items are not deletion commands").executeForList(context);
  assert.equal(rows.length,1);const order=rows[0];assert.equal(order.orderItemList().length,1);
  order.updateOrderNote("Edited through an item preview");await order.auditAs("Edit Order note without replacing its item collection").save(context);
}
async function removeLine(context:UserContext,rollback:boolean) {
  const order=await load(context),items=order.orderItemList();
  const targets=items.filter(i=>E.orderItem(i).skuCode().eval()==="SKU-PEN");assert.equal(targets.length,1);assert(items.length>1&&items.length<=100);
  const target=targets[0];let total=0;
  for(const item of items) {
    const e=E.orderItem(item),price=required(e.unitPriceMinor().eval()),units=required(e.quantity().eval());
    assert(Number.isSafeInteger(price)&&price>=0&&price<=100000&&Number.isSafeInteger(units)&&units>=1&&units<=100);
    assert.equal(e.lineTotalMinor().eval(),price*units);if(item!==target)total+=price*units;
  }
  assert(Number.isSafeInteger(total)&&total<=1000000000);
  if(rollback) {
    const winner=required(await Q.orderItems().withIdIs(required(E.orderItem(target).id().eval())).limit(2)
      .comment("Load independent deletion competitor").purpose("Test rollback when explicit deletion is stale").executeForOne(context));
    winner.updateProductName("Pen (concurrent winner)");await winner.auditAs("Advance Order item before stale deletion probe").save(context);
  }
  target.markForDeletion();order.updateTotalMinor(total);console.log("ORDER_REMOVAL_ATTEMPT");
  await order.auditAs("Remove Order line and recompute total atomically").save(context);
}
async function transition(context:UserContext) {
  const target=required(process.env.ORDER_TARGET),next=Number(required(process.env.ORDER_NEXT_STATUS));
  const rows=await Q.customerOrders().withOrderNumberIs(target).limit(2)
    .comment("Load full Order before state transition").purpose("Apply the Order lifecycle policy with original version").executeForList(context);
  assert.equal(rows.length,1);const order=rows[0],current=Number(E.customerOrder(order).orderStatusId().eval());
  const result={target,from:current,to:next,observedVersion:E.customerOrder(order).version().eval()};
  if(!((current===1001&&(next===1002||next===1003))||(current===1002&&next===1003)))return {...result,outcome:"rejected",reason:"Transition not allowed"};
  if(next===1002)order.updateOrderStatusToConfirmed();else order.updateOrderStatusToCancelled();
  await order.auditAs("Apply an allowed Order status transition").save(context);return {...result,outcome:"committed",reason:""};
}

type PageOrder=Awaited<ReturnType<typeof load>>;
function pageRows(orders:PageOrder[],preview:boolean) {
  return orders.map(order=>({id:Number(E.customerOrder(order).id().eval()),orderNumber:E.customerOrder(order).orderNumber().eval(),
    buyer:E.customerOrder(order).buyerReference().eval(),totalMinor:E.customerOrder(order).totalMinor().eval(),version:E.customerOrder(order).version().eval(),
    ...(preview?{items:order.orderItemList().map(i=>({id:Number(E.orderItem(i).id().eval()),sku:E.orderItem(i).skuCode().eval(),lineTotalMinor:E.orderItem(i).lineTotalMinor().eval(),version:E.orderItem(i).version().eval()}))}:{})}));
}
async function boundedPage(context:UserContext) {
  const offset=Number(process.env.ORDER_PAGE_OFFSET),limit=Number(process.env.ORDER_PAGE_LIMIT),buyer=required(process.env.ORDER_PAGE_BUYER);
  console.log("ORDER_PAGES_BEGIN");
  if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>3)
    return {rejected:true,reason:"Page bounds must be offset >= 0 and limit in [1, 3]"};
  const page=await Q.customerOrders().withBuyerReferenceIs(buyer).orderByTotalMinorAscending().orderByIdAscending()
    .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(1)).offset(offset).limit(limit).count()
    .comment("Read bounded Order pages").purpose("Compare filtered totals and per-order item previews").executeForList(context);
  return {offset,limit,buyer,rows:pageRows(page,true),total:required(page.totalCount)};
}
async function exportPages(context:UserContext) {
  const mode=required(process.env.ORDER_EXPORT_MODE),complete=mode==="asc"||mode==="desc";
  assert(["asc","desc","miss","composite","predicate"].includes(mode));
  const pages:unknown[]=[];let fallbackCount=0,seekCount=0,ended=false;console.log("ORDER_PAGES_BEGIN");
  for(let index=0;index<(complete?10:2);index++) {
    const offset=(index+(mode==="miss"?1:0))*3,buyer=mode==="predicate"&&index===1?"BUYER-CONTROL":"BUYER-EXPORT";
    let query=Q.customerOrders().withBuyerReferenceIs(buyer);
    if(mode==="composite")query=query.orderByTotalMinorAscending().orderByIdAscending();
    else query=mode==="desc"?query.orderByIdDescending():query.orderByIdAscending();
    console.log("ORDER_EXPORT_PAGE "+index);
    const page=await query.offset(offset).limit(3).optimizeForContinuousPageFetchWith("order-export-"+mode,300).count()
      .comment("Export Order pages").purpose("Export complete bounded Order identities through one trusted context").executeForList(context);
    const plan=required(context.continuousPagePlan);if(plan==="CURSOR_SEEK")seekCount++;else if(plan.startsWith("OFFSET_FALLBACK:"))fallbackCount++;
    pages.push({offset,buyer,rows:pageRows(page,false),total:required(page.totalCount),plan});
    if(complete&&page.length===0){ended=true;break;}
  }
  assert(!complete||ended,"Export page budget exhausted");return {mode,pages,fallbackCount,seekCount};
}

// Application-owned implementation of the runtime's public retained-store boundary.
// TTL and explicit invalidation belong to this store; query plans remain native.
class ObservedIds {
  values=new Map<string,{ids:BigUint64Array;expiresAt:number}>();events:unknown[]=[];lastKey="";
  get(key:string){this.lastKey=key;let value=this.values.get(key);if(value&&value.expiresAt<=Date.now()){this.values.delete(key);value=undefined;}this.events.push({op:"get",key,hit:!!value});return value;}
  put(key:string,value:{ids:BigUint64Array;expiresAt:number}){assert(this.values.size<20);this.values.set(key,value);this.events.push({op:"put",key,ids:Array.from(value.ids,Number)});}
  invalidate(key:string){assert(key);this.values.delete(key);this.events.push({op:"invalidate",key});}
}
async function retainedPages(context:UserContext) {
  const mode=required(process.env.ORDER_RETAINED_MODE),store=new ObservedIds();context.installIdSetPaginationStore(store);
  const offsets:Record<string,number[]>={jumps:[6,0,3,9,0],empty:[0,3],overflow:[3,0],isolation:[0,0,3],expiry:[0,3],invalidate:[0,3,6]};assert(offsets[mode]);
  const pages:unknown[]=[];console.log("ORDER_INSIGHTS_BEGIN");
  for(const [index,offset] of offsets[mode].entries()) {
    if(mode==="expiry"&&index===1){const start=Date.now();await new Promise(resolve=>setTimeout(resolve,1300));store.events.push({op:"wait",elapsedMs:Date.now()-start});}
    if(mode==="invalidate"&&index===2)store.invalidate(store.lastKey);
    const buyer=mode==="empty"?"BUYER-MISSING":mode==="isolation"&&index===1?"BUYER-CONTROL":"BUYER-EXPORT";console.log("ORDER_RETAINED_PAGE "+index);
    const page=await Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs("USD").orderByTotalMinorAscending().orderByIdAscending()
      .offset(offset).limit(3).optimizePaginationWithIdSetConfig("order-retained-"+mode,mode==="expiry"?1:300,mode==="overflow"?4:20).count()
      .comment("Read retained Order IDs").purpose("Verify random jumps and retained-set lifecycle").executeForList(context);
    pages.push({offset,buyer,currency:"USD",rows:pageRows(page,false),total:page.totalCount,plan:context.idSetPaginationPlan,observedCount:context.idSetPaginationCount});
  }
  return {mode,pages,events:store.events};
}
async function orderSummary(context:UserContext) {
  const buyer=required(process.env.ORDER_SUMMARY_BUYER),currency=required(process.env.ORDER_SUMMARY_CURRENCY),minimum=Number(process.env.ORDER_SUMMARY_MINIMUM);console.log("ORDER_INSIGHTS_BEGIN");
  const groups=await Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
    .groupByOrderStatus().countAs("count").sumTotalMinorAs("totalMinor").limit(4)
    .comment("Summarize filtered Order amounts by status").purpose("Compute same-currency Order summaries in the provider").executeForRows(context);
  const summary=await Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
    .countAs("count").sumTotalMinorAs("totalMinor").limit(1)
    .comment("Summarize the complete filtered Order set").purpose("Compare exact counts and money independent of page size").executeForRows(context);
  const sets:unknown[]=[];let rows:unknown=[],total:unknown;
  for(const all of [true,false]) {
    const page=await Q.customerOrders().withBuyerReferenceIs(buyer).withCurrencyCodeIs(currency).withTotalMinorGreaterThanOrEqualTo(minimum)
      .facetByOrderStatusAs("statuses",Q.orderStatusesWithMinimalFields().selectCode().countCustomerOrdersAs("count").limit(4),all)
      .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(1)).orderByIdAscending().limit(3).count()
      .comment("Read Order status buckets and bounded item previews").purpose("Keep rows facets and counts on the same filtered set").executeForList(context);
    sets.push(Object.fromEntries(required(page.facet("statuses")).map(r=>[String(r.code),Number(r.count)])));if(all){rows=pageRows(page,true);total=page.totalCount;}
  }
  return {buyer,currency,minimum,groups:groups.map(r=>({statusId:Number(r.orderStatus),count:Number(r.count),totalMinor:Number(r.totalMinor)})),summary,allBuckets:sets[0],matchedBuckets:sets[1],rows,total};
}

async function worker(context:UserContext) {
  const name=required(process.env.ORDER_WORKER), target=required(process.env.ORDER_TARGET), note=required(process.env.ORDER_NOTE);
  const rows=await Q.customerOrders().withOrderNumberIs(target).limit(2)
    .comment("Load complete Order before write barrier").purpose("Retain original version for concurrent note update").executeForList(context);
  assert.equal(rows.length,1); const order=rows[0];
  const result={worker:name,target,note,pid:process.pid,observedVersion:E.customerOrder(order).version().eval(),observedNote:E.customerOrder(order).orderNote().eval()};
  const barrier=required(process.env.ORDER_BARRIER), ready=barrier+"/"+name;
  fs.writeFileSync(ready+".tmp",JSON.stringify(result));fs.renameSync(ready+".tmp",ready+".ready");
  const deadline=Date.now()+45000;
  while(!fs.existsSync(barrier+"/"+required(process.env.ORDER_RELEASE))) {
    assert(Date.now()<deadline,"Worker barrier timeout");await new Promise(resolve=>setTimeout(resolve,10));
  }
  order.updateOrderNote(note); let outcome="committed",conflictReason="";
  try { await order.auditAs("Revise Order note with optimistic version").save(context); }
  catch(error) { outcome="conflict";conflictReason=String(error); }
  console.log("ORDER_WORKER "+JSON.stringify({...result,outcome,conflictReason}));
}

async function main() {
  const phase=process.argv[2], database=required(process.env.ORDER_DATABASE);
  const provider=new SQLiteTeaQLClient(database,{}); provider.install(GENERATED_RUNTIME_MODULE);
  const context=new UserContext().insertResource("dataService",provider); if(phase!=="worker") await context.ensureSchema();
  if(phase==="insights-retained"){report(phase,await retainedPages(context));}
  else if(phase==="insights-summary"){report(phase,await orderSummary(context));}
  else if(phase==="pages-bounded") report(phase,await boundedPage(context));
  else if(phase==="pages-export") report(phase,await exportPages(context));
  else if(phase==="complete-read") report(phase,await completeRead(context));
  else if(phase==="omission-probe") {await omitPreview(context);report(phase,{previewCount:1});}
  else if(phase==="remove-line") {await removeLine(context,false);report(phase,{removed:"SKU-PEN"});}
  else if(phase==="remove-conflict") {let reason="";try{await removeLine(context,true);}catch(error){reason=String(error);}assert(reason,"Stale deletion accepted");report(phase,{rejected:true,reason});}
  else if(phase==="transition") report(phase,await transition(context));
  else if(phase==="guard-edit") {let reason="";try{await edit(context,3);}catch(error){reason=String(error);}assert(reason.includes("Only DRAFT orders can be edited"));report(phase,{rejected:true,reason:"Only DRAFT orders can be edited"});}
  else if(phase==="worker") await worker(context);
  else if(phase==="bootstrap") {}
  else if(phase==="seed") {
    const fixture:{orders:Order[]}=JSON.parse(fs.readFileSync(required(process.env.ORDER_FIXTURE),"utf8"));
    for(const input of fixture.orders) {
      const order=Q.customerOrders().comment("Create fixture order").purpose("Seed Order workflow").newEntity(context);
      order.updateCommercePlatform(1); if(input.order_status==="CONFIRMED")order.updateOrderStatusToConfirmed();else if(input.order_status==="CANCELLED")order.updateOrderStatusToCancelled();else{assert.equal(input.order_status,"DRAFT");order.updateOrderStatusToDraft();} order.updateOrderNumber(input.order_number);
      order.updateBuyerReference(input.buyer_reference); order.updateCurrencyCode(input.currency_code);
      order.updateTotalMinor(input.total_minor); order.updateOrderNote(input.order_note);
      const saved=await order.auditAs(SEED).save(context);
      for(const inputItem of input.items) {
        const item=Q.orderItems().comment("Create fixture order item").purpose("Seed Order workflow").newEntity(context);
        item.updateCustomerOrder(required(E.customerOrder(saved).id().eval())); item.updateSkuCode(inputItem.sku_code);
        item.updateProductName(inputItem.product_name); item.updateQuantity(inputItem.quantity);
        item.updateUnitPriceMinor(inputItem.unit_price_minor); item.updateLineTotalMinor(inputItem.line_total_minor);
        await item.auditAs(SEED).save(context);
      }
    }
  }
  // scenario: draft-graph, restart-readback
  else if(phase==="p1-read"||phase==="draft-graph"||phase==="restart-readback") report(phase,await graph(context));
  // scenario: note-value, note-null, note-empty
  else if(["note-value","note-null","note-empty"].includes(phase)) {
    const number=phase==="note-null"?"ORD-2026-1002":phase==="note-empty"?"ORD-2026-1003":"ORD-2026-1001";
    const order=required(await Q.customerOrdersWithMinimalFields().selectOrderNote().withOrderNumberIs(number).limit(2)
      .comment("Select nullable order note").purpose("Verify loaded note and null-only default").executeForOne(context));
    const expression=E.customerOrder(order).orderNote(); report(phase,{value:expression.eval()??null,fallback:expression.orElse("No note")});
  }
  // scenario: note-not-loaded
  else if(phase==="note-not-loaded") {
    const order=required(await Q.customerOrdersWithMinimalFields().selectOrderNumber().withOrderNumberIs("ORD-2026-1001").limit(2)
      .comment("Omit order note from projection").purpose("Expose missing-field errors").executeForOne(context));
    report(phase,{eval:missing(()=>E.customerOrder(order).orderNote().eval()),fallback:missing(()=>E.customerOrder(order).orderNote().orElse("No note"))});
  }
  // scenario: invalid-quantity
  else if(phase==="invalid-quantity") {
    const results=[];
    for(const quantity of [0,-1,1.5,101]) {
      try { await edit(context,quantity); throw new Error("Invalid quantity accepted"); }
      catch(error) { assert(error instanceof RangeError); results.push({quantity,rejected:true,reason:error.message}); }
    }
    report(phase,results);
  }
  // scenario: draft-edit
  else if(phase==="draft-edit") { await edit(context,3); report(phase,await graph(context)); }
  else if(phase==="rollback-probe") {
    let reason=""; try { await edit(context,3,true); } catch(error) { reason=String(error); }
    assert(reason,"Stale child accepted"); report(phase,{rejected:true,reason});
  } else throw new Error("Unknown phase: "+phase);
  console.log("ORDER_OK phase="+phase);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
