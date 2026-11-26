import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {UserContext} from 'teaql-ts';import {SQLiteTeaQLClient} from 'teaql-ts/sql/sqlite';
import {GENERATED_RUNTIME_MODULE} from './runtime-module';import {Q} from './generated/Q';import {E} from './generated/E';
const SEED='Seed stock reservation fixture',RESERVE='Reserve Order inventory atomically';
const TRUSTED:Record<string,readonly [string,string,string]>={a:['ACTOR-A','TENANT-A','BUYER-A'],b:['ACTOR-B','TENANT-A','BUYER-B'],c:['ACTOR-C','TENANT-B','BUYER-A']};
class Denied extends Error{};type Input=Record<string,any>;
function validate(token:string,r:Input){
 if(!Object.hasOwn(TRUSTED,token))throw new Denied('UNAUTHENTICATED');
 if(['tenant','buyer','actor','permissions','policy','userContext'].some(k=>Object.hasOwn(r,k)))throw new Denied('FORGED_SCOPE');
 if(Object.keys(r).sort().join(',')!=='orderNumber,quantity,requestKey,sku'||!Number.isSafeInteger(r.quantity)||r.quantity<1||r.quantity>10||typeof r.requestKey!=='string'||!/^[A-Z0-9-]{1,64}$/.test(r.requestKey)||['orderNumber','sku'].some(k=>typeof r[k]!=='string'||r[k].length<1||r[k].length>64))throw new Denied('INVALID_REQUEST');
}
function conflict(error:unknown){const t=String(error).toLowerCase();return !['busy','locked','timeout'].some(w=>t.includes(w))&&['version','optimistic','conflict','stale','authoritative persisted state'].some(w=>t.includes(w));}
async function barrier(root:any,order:any,stock:any,r:Input,token:string){if(!process.env.ORDER_BARRIER)return;const folder=process.env.ORDER_BARRIER,worker=process.env.ORDER_WORKER!;
 const ready={pid:process.pid,session:token,requestKey:r.requestKey,orderNumber:r.orderNumber,quantity:r.quantity,rootVersion:Number(E.commercePlatform(root).version().eval()),inventoryVersion:Number(E.inventory(stock).version().eval()),available:Number(E.inventory(stock).availableQuantity().eval()),orderVersion:Number(E.customerOrder(order).version().eval())};
 fs.writeFileSync(path.join(folder,worker+'.tmp'),JSON.stringify(ready));fs.renameSync(path.join(folder,worker+'.tmp'),path.join(folder,worker+'.ready'));const deadline=Date.now()+45000;while(!fs.existsSync(path.join(folder,'release'))){assert(Date.now()<deadline,'Barrier timeout');await new Promise(resolve=>setTimeout(resolve,10));}}
async function handle(context:UserContext,token:string,r:Input){const reasons:string[]=[];let attempts=0;const result=(code:string,receiptId:number|null=null)=>({code,receiptId,attempts,conflicts:reasons.length,conflictReasons:reasons});try{
 validate(token,r);const [actor,tenant,buyer]=TRUSTED[token];
 for(let attempt=0;attempt<3;attempt++){
  attempts++;
  const roots=await Q.commercePlatforms().withTenantKeyIs(tenant)
   .selectCustomerOrderListWith(Q.customerOrders().withBuyerReferenceIs(buyer).withOrderNumberIs(r.orderNumber).limit(2))
   .selectInventoryListWith(Q.inventory().withSkuCodeIs(r.sku).limit(2))
   .selectStockReservationListWith(Q.stockReservations().withBuyerReferenceIs(buyer).withRequestKeyIs(r.requestKey).limit(2))
   .limit(2).comment('Load trusted tenant reservation aggregate').purpose('Bind Order inventory and receipt to server session').executeForList(context);
  assert.equal(roots.length,1);const root=roots[0],receipts=root.stockReservationList();assert(receipts.length<=1);
  if(receipts.length){const e=E.stockReservation(receipts[0]),same=e.orderNumber().eval()===r.orderNumber&&e.skuCode().eval()===r.sku&&Number(e.quantity().eval())===r.quantity;return result(same?'REPLAY':'IDEMPOTENCY_CONFLICT',same?Number(e.id().eval()):null);}
  const orders=root.customerOrderList(),stocks=root.inventoryList();if(orders.length!==1||stocks.length!==1)throw new Denied('NOT_FOUND');const order=orders[0],stock=stocks[0],oe=E.customerOrder(order),se=E.inventory(stock);
  if(Number(oe.orderStatusId().eval())!==1001)throw new Denied('ORDER_NOT_DRAFT');
  const items=await Q.orderItems().filterByCustomerOrder(Number(oe.id().eval())).limit(2).comment('Validate complete bounded Order items').purpose('Reject mismatched reservation quantity or SKU').executeForList(context);
  if(items.length!==1||E.orderItem(items[0]).skuCode().eval()!==r.sku||Number(E.orderItem(items[0]).quantity().eval())!==r.quantity)throw new Denied('INVALID_ORDER_ITEMS');
  const available=Number(se.availableQuantity().eval()),reserved=Number(se.reservedQuantity().eval());assert(available>=0&&reserved>=0);if(available<r.quantity)throw new Denied('OUT_OF_STOCK');if(attempt===0)await barrier(root,order,stock,r,token);
  root.updateReservationSequence(Number(E.commercePlatform(root).reservationSequence().eval())+1);order.updateOrderStatus(1002);stock.updateAvailableQuantity(available-r.quantity);stock.updateReservedQuantity(reserved+r.quantity);
  const receipt=Q.stockReservations().comment('Create immutable scoped reservation receipt').purpose('Commit request idempotency with inventory').newEntity(context);
  receipt.updateCommercePlatform(Number(E.commercePlatform(root).id().eval()));receipt.updateCustomerOrder(Number(oe.id().eval()));receipt.updateInventory(Number(se.id().eval()));receipt.updateRequestKey(r.requestKey);receipt.updateBuyerReference(buyer);receipt.updateQuantity(r.quantity);receipt.updateOrderNumber(r.orderNumber);receipt.updateSkuCode(r.sku);receipts.push(receipt);
  try{await root.auditAs(RESERVE).save(context);}catch(error){if(String(error).includes('STOCK_RESERVATION_TEST_ABORT'))return {...result('TRANSACTION_ABORTED'),reason:String(error)};if(!conflict(error))throw error;reasons.push(String(error));continue;}
  const saved=await Q.stockReservations().filterByCommercePlatform(Number(E.commercePlatform(root).id().eval())).withBuyerReferenceIs(buyer).withRequestKeyIs(r.requestKey).limit(2).comment('Read committed reservation receipt').purpose('Return durable idempotency identity').executeForList(context);assert.equal(saved.length,1);return result('RESERVED',Number(E.stockReservation(saved[0]).id().eval()));
 }return result('CONFLICT_LIMIT');
 }catch(error){if(error instanceof Denied)return result(error.message);throw error;}}
async function seed(context:UserContext){const f=JSON.parse(fs.readFileSync(process.env.ORDER_FIXTURE!,'utf8')),roots=await Q.commercePlatforms().limit(2).comment('Read initialized stock root').purpose(SEED).executeForList(context);assert.equal(roots.length,1);
 for(const [n,t] of f.tenants.entries()){
  const root=n===0?roots[0]:Q.commercePlatforms().comment('Create tenant').purpose(SEED).newEntity(context);root.updateName('Tenant '+t.key.at(-1));root.updateTenantKey(t.key);root.updateReservationSequence(0);await root.auditAs(SEED).save(context);const rid=Number(E.commercePlatform(root).id().eval());
  for(const [sku,qty] of [[f.sku,t.available],[f.controlSku,f.controlAvailable]] as const){const stock=Q.inventory().comment('Create SKU inventory').purpose(SEED).newEntity(context);stock.updateCommercePlatform(rid);stock.updateSkuCode(sku);stock.updateAvailableQuantity(qty);stock.updateReservedQuantity(0);stock.updateWarehouseNote('Initial warehouse stock');await stock.auditAs(SEED).save(context);}
  for(const buyer of f.buyers)for(const d of f.orders){const o=Q.customerOrders().comment('Create stock Order').purpose(SEED).newEntity(context);o.updateCommercePlatform(rid);o.updateOrderStatusToDraft();o.updateOrderNumber(d.number);o.updateBuyerReference(buyer);o.updateCurrencyCode('USD');o.updateTotalMinor(d.quantity*f.unitPriceMinor);o.updateOrderNote('Stock reservation fixture order');await o.auditAs(SEED).save(context);
   const i=Q.orderItems().comment('Create complete Order line').purpose(SEED).newEntity(context);i.updateCustomerOrder(Number(E.customerOrder(o).id().eval()));i.updateSkuCode(f.sku);i.updateProductName(f.sku);i.updateQuantity(d.quantity);i.updateUnitPriceMinor(f.unitPriceMinor);i.updateLineTotalMinor(d.quantity*f.unitPriceMinor);await i.auditAs(SEED).save(context);}
 }}
async function main(){const phase=process.argv[2],provider=new SQLiteTeaQLClient(process.env.ORDER_DATABASE!,{});provider.install(GENERATED_RUNTIME_MODULE);const context=new UserContext().insertResource('dataService',provider);if(['bootstrap','seed'].includes(phase))await context.ensureSchema();if(phase==='seed')await seed(context);else if(['request','worker'].includes(phase)){console.log('ORDER_STOCK_BEGIN');console.log('ORDER_STOCK_RESULT '+JSON.stringify(await handle(context,process.env.ORDER_SESSION??'',JSON.parse(fs.readFileSync(process.env.ORDER_REQUEST!,'utf8')))));}else if(phase!=='bootstrap')throw new Error('Unknown phase');console.log('ORDER_OK phase='+phase);}
main().catch(e=>{console.error(e);process.exitCode=1;});
