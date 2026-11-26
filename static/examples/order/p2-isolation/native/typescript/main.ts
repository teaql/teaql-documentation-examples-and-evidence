import assert from 'node:assert/strict';
import fs from 'node:fs';
import {UserContext} from 'teaql-ts';
import {SQLiteTeaQLClient} from 'teaql-ts/sql/sqlite';
import {GENERATED_RUNTIME_MODULE} from './runtime-module';
import {Q} from './generated/Q';import {E} from './generated/E';
const SEED='Seed isolated tenant Order fixture',NOTE='Edit own tenant and buyer Order note',ITEM='Edit own tenant and buyer Order item label';
const TRUSTED:Record<string,readonly [string,string,string]>={a:['ACTOR-A','TENANT-A','BUYER-A'],b:['ACTOR-B','TENANT-A','BUYER-B'],c:['ACTOR-C','TENANT-B','BUYER-A'],d:['ACTOR-D','TENANT-B','BUYER-B'],readonly:['ACTOR-READ','TENANT-A','BUYER-A']};
class Denied extends Error{}
type Request=Record<string,any>;
function validate(token:string,r:Request):number{
 if(!Object.hasOwn(TRUSTED,token))throw new Denied('UNAUTHENTICATED');
 if(['tenant','buyer','actor','permissions','policy','userContext'].some(k=>Object.hasOwn(r,k)))throw new Denied('FORGED_SCOPE');
 if(!['list','detail','items','summary','retained','edit-note','edit-item'].includes(r.op)||Object.keys(r).some(k=>!['op','orderId','orderNumber','itemId','limit','patch'].includes(k)))throw new Denied('INVALID_REQUEST');
 const limit=Object.hasOwn(r,'limit')?r.limit:2;if(!Number.isInteger(limit)||limit<1||limit>2)throw new Denied('INVALID_BOUNDS');
 for(const k of ['orderId','itemId'])if(Object.hasOwn(r,k)&&(!Number.isSafeInteger(r[k])||r[k]<=0))throw new Denied('INVALID_REQUEST');
 if(['detail','items','edit-note','edit-item'].includes(r.op)&&!Object.hasOwn(r,'orderId')&&typeof r.orderNumber!=='string')throw new Denied('INVALID_REQUEST');
 if(['items','edit-item'].includes(r.op)&&!Object.hasOwn(r,'itemId'))throw new Denied('INVALID_REQUEST');
 if(r.op.startsWith('edit-')){
  if(token==='readonly')throw new Denied('FORBIDDEN_OPERATION');const field=r.op==='edit-note'?'orderNote':'productName',p=r.patch;
  if(!p||Array.isArray(p)||Object.keys(p).length!==1||typeof p[field]!=='string'||p[field].length<1||p[field].length>80)throw new Denied('FORBIDDEN_FIELD');
 }else if(Object.hasOwn(r,'patch'))throw new Denied('FORBIDDEN_FIELD');return limit;
}
function row(o:any,children=true){return {id:Number(E.customerOrder(o).id().eval()),buyer:E.customerOrder(o).buyerReference().eval(),orderNumber:E.customerOrder(o).orderNumber().eval(),note:E.customerOrder(o).orderNote().eval(),totalMinor:E.customerOrder(o).totalMinor().eval(),version:E.customerOrder(o).version().eval(),...(children?{items:o.orderItemList().map((i:any)=>({id:Number(E.orderItem(i).id().eval()),sku:E.orderItem(i).skuCode().eval(),productName:E.orderItem(i).productName().eval(),version:E.orderItem(i).version().eval()}))}:{})};}

async function handle(context:UserContext,token:string,r:Request):Promise<any>{try{
 const limit=validate(token,r),[actor,tenant,buyer]=TRUSTED[token];
 const roots=await Q.commercePlatforms().withTenantKeyIs(tenant).limit(2).comment('Resolve tenant from trusted server session').purpose('Bind the authorized Order scope').executeForList(context);
 if(roots.length!==1)throw new Denied('INVALID_TRUSTED_SCOPE');const root=Number(E.commercePlatform(roots[0]).id().eval());
 const scoped=()=>Q.customerOrders().filterByCommercePlatform(root).withBuyerReferenceIs(buyer);
 if(r.op==='summary'){const values=await scoped().countAs('count').sumTotalMinorAs('amount').limit(1).comment('Summarize only authorized Orders').purpose('Enforce tenant and buyer scope on aggregates').executeForRows(context);return {code:'OK',actor,tenant,buyer,count:Number(values[0].count),amount:Number(values[0].amount)};}
 let q=scoped().orderByIdAscending();if(r.op!=='retained')q=q.selectOrderItemListWith(Q.orderItems().orderByIdAscending().limit(3));
 if(Object.hasOwn(r,'orderId'))q=q.withIdIs(r.orderId);if(Object.hasOwn(r,'orderNumber'))q=q.withOrderNumberIs(r.orderNumber);
 if(r.op==='retained')q=q.optimizePaginationWithIdSetConfig('order-isolation-shared',300,20);
 const fetched=await q.limit(limit).comment('Load authorized Orders and bounded owned items').purpose('Apply trusted tenant and buyer predicates before provider access').executeForPage(context,0,limit);const page=fetched.data;
 const plan=context.idSetPaginationPlan;
 if(['list','retained'].includes(r.op))return {code:'OK',actor,tenant,buyer,rows:page.map(o=>row(o,r.op!=='retained')),total:page.totalCount,...(r.op==='retained'?{plan}:{})};
 if(page.length!==1)throw new Denied('NOT_FOUND');const order=page[0],items=order.orderItemList();if(items.length>2)throw new Denied('ITEM_LIMIT');
 const item=items.find((i:any)=>Number(E.orderItem(i).id().eval())===r.itemId);if(['items','edit-item'].includes(r.op)&&!item)throw new Denied('NOT_FOUND');
 if(r.op==='edit-note'){const loaded=await scoped().withIdIs(Number(E.customerOrder(order).id().eval())).limit(2).comment('Reload authorized complete Order scalars').purpose('Save one authorized note without touching item graphs').executeForOne(context);if(!loaded)throw new Denied('NOT_FOUND');loaded.updateOrderNote(r.patch.orderNote);await loaded.auditAs(NOTE).save(context);return {code:'OK',changed:true};}
 if(r.op==='edit-item'){item!.updateProductName(r.patch.productName);await item!.auditAs(ITEM).save(context);return {code:'OK',changed:true};}
 const value=row(order);if(r.op==='items')value.items=value.items!.filter((i:any)=>i.id===r.itemId);return {code:'OK',actor,tenant,buyer,rows:[value],total:page.totalCount};
 }catch(e){if(e instanceof Denied)return {code:e.message};throw e;}}
async function seed(context:UserContext){
 const roots=await Q.commercePlatforms().limit(2).comment('Read initialized tenant root').purpose('Seed isolated Order fixture').executeForList(context);assert.equal(roots.length,1);
 for(const [n,tenant] of ['TENANT-A','TENANT-B'].entries()){
  const root=n===0?roots[0]:Q.commercePlatforms().comment('Create tenant root').purpose('Seed isolated Order fixture').newEntity(context);root.updateName('Tenant '+tenant.at(-1));root.updateTenantKey(tenant);const saved=await root.auditAs(SEED).save(context);
  for(const buyer of ['BUYER-A','BUYER-B'])for(const number of ['ORD-SHARED-001','ORD-SHARED-002']){
   const o=Q.customerOrders().comment('Create tenant-owned Order').purpose('Seed isolated Order fixture').newEntity(context);o.updateCommercePlatform(Number(E.commercePlatform(saved).id().eval()));o.updateOrderStatusToDraft();o.updateOrderNumber(number);o.updateBuyerReference(buyer);o.updateCurrencyCode('USD');o.updateTotalMinor(3850);o.updateOrderNote('Original '+tenant+' '+buyer);const persisted=await o.auditAs(SEED).save(context);
   for(const [sku,quantity,price,total] of [['SKU-NOTEBOOK',2,1250,2500],['SKU-PEN',3,450,1350]] as const){const i=Q.orderItems().comment('Create owned Order line').purpose('Seed isolated Order fixture').newEntity(context);i.updateCustomerOrder(Number(E.customerOrder(persisted).id().eval()));i.updateSkuCode(sku);i.updateProductName(sku);i.updateQuantity(quantity);i.updateUnitPriceMinor(price);i.updateLineTotalMinor(total);await i.auditAs(SEED).save(context);}
  }
 }
}
class ObservedIds {
  values=new Map<string,{ids:BigUint64Array;expiresAt:number}>();events:unknown[]=[];lastKey="";
  get(key:string){this.lastKey=key;let value=this.values.get(key);if(value&&value.expiresAt<=Date.now()){this.values.delete(key);value=undefined;}this.events.push({op:"get",key,hit:!!value});return value;}
  put(key:string,value:{ids:BigUint64Array;expiresAt:number}){assert(this.values.size<20);this.values.set(key,value);this.events.push({op:"put",key,ids:Array.from(value.ids,Number)});}
  invalidate(key:string){assert(key);this.values.delete(key);this.events.push({op:"invalidate",key});}
}

async function main(){const phase=process.argv[2],provider=new SQLiteTeaQLClient(process.env.ORDER_DATABASE!,{});provider.install(GENERATED_RUNTIME_MODULE);const context=new UserContext().insertResource('dataService',provider);context.installIdSetPaginationStore(new ObservedIds());if(['bootstrap','seed'].includes(phase))await context.ensureSchema();
 if(phase==='seed')await seed(context);
 else if(phase==='request'){const r=JSON.parse(fs.readFileSync(process.env.ORDER_REQUEST!,'utf8'));console.log('ORDER_ISOLATION_BEGIN');console.log('ORDER_ISOLATION_RESULT '+JSON.stringify(await handle(context,process.env.ORDER_SESSION??'',r)));}
 else if(phase==='cache'){console.log('ORDER_ISOLATION_BEGIN');const pages=[];for(const token of ['a','b','c','a'])pages.push(await handle(context,token,{op:'retained',limit:1}));console.log('ORDER_ISOLATION_RESULT '+JSON.stringify({pages}));}
 else if(phase!=='bootstrap')throw new Error('Unknown phase');console.log('ORDER_OK phase='+phase);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
