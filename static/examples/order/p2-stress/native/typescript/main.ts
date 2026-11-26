import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {UserContext} from 'teaql-ts';import {SQLiteDriver} from 'teaql-ts/sql/sqlite';import {AbstractSQLTeaQLClient,SqlSession,SqlQueryResult} from 'teaql-ts/sql/core';
import {GENERATED_RUNTIME_MODULE} from './runtime-module';import {Q} from './generated/Q';import {E} from './generated/E';
const SEED='Seed stock reservation fixture',RESERVE='Reserve Order inventory atomically';
async function seed(context:UserContext){const f=JSON.parse(fs.readFileSync(process.env.ORDER_FIXTURE!,'utf8')),roots=await Q.commercePlatforms().limit(2).comment('Read initialized stock root').purpose(SEED).executeForList(context);assert.equal(roots.length,1);
 for(const [n,t] of f.tenants.entries()){
  const root=n===0?roots[0]:Q.commercePlatforms().comment('Create tenant').purpose(SEED).newEntity(context);root.updateName('Tenant '+t.key.at(-1));root.updateTenantKey(t.key);root.updateReservationSequence(0);await root.auditAs(SEED).save(context);const rid=Number(E.commercePlatform(root).id().eval());
  for(const [sku,qty] of [[f.sku,t.available],[f.controlSku,f.controlAvailable]] as const){const stock=Q.inventory().comment('Create SKU inventory').purpose(SEED).newEntity(context);stock.updateCommercePlatform(rid);stock.updateSkuCode(sku);stock.updateAvailableQuantity(qty);stock.updateReservedQuantity(0);stock.updateWarehouseNote('Initial warehouse stock');await stock.auditAs(SEED).save(context);}
  for(const buyer of f.buyers)for(const d of f.orders){const o=Q.customerOrders().comment('Create stock Order').purpose(SEED).newEntity(context);o.updateCommercePlatform(rid);o.updateOrderStatusToDraft();o.updateOrderNumber(d.number);o.updateBuyerReference(buyer);o.updateCurrencyCode('USD');o.updateTotalMinor(d.quantity*f.unitPriceMinor);o.updateOrderNote('Stock reservation fixture order');await o.auditAs(SEED).save(context);
   const i=Q.orderItems().comment('Create complete Order line').purpose(SEED).newEntity(context);i.updateCustomerOrder(Number(E.customerOrder(o).id().eval()));i.updateSkuCode(f.sku);i.updateProductName(f.sku);i.updateQuantity(d.quantity);i.updateUnitPriceMinor(f.unitPriceMinor);i.updateLineTotalMinor(d.quantity*f.unitPriceMinor);await i.auditAs(SEED).save(context);}
 }}

const REASON='Stress Order and item atomically',folder=process.env.ORDER_STRESS_FOLDER??'.';
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
function publish(name:string,value:unknown){const tmp=path.join(folder,name+'.tmp');fs.writeFileSync(tmp,JSON.stringify(value));fs.renameSync(tmp,path.join(folder,name+'.json'));}
async function wait(name:string){const end=Date.now()+90000;while(!fs.existsSync(path.join(folder,name))){assert(Date.now()<end,'Stress protocol timeout '+name);await sleep(2);}}
class Gate{mode='normal';calibrate=false;tasks=0;started=0;finished=0;driver!:ObservedDriver;
 metrics(){const db=(this.driver as unknown as {database:{open:boolean,inTransaction:boolean}}).database;return {activeTransactions:Number(db.inTransaction),activeTasks:this.tasks,startedTasks:this.started,finishedTasks:this.finished,openConnections:Number(db.open),fd:fs.readdirSync('/dev/fd').length,activeResources:process.getActiveResourcesInfo()};}
 async checkpoint(){if(this.mode==='cancel'){if(this.calibrate){publish('held',this.metrics());await wait('held-release');}const abort=new AbortController();abort.abort();abort.signal.throwIfAborted();}}
}
class ObservedDriver extends SQLiteDriver{constructor(file:string,readonly g:Gate){super(file);g.driver=this;}
 override async query(sql:string,values:any[]=[]):Promise<SqlQueryResult>{const result=await super.query(sql,values);if(/UPDATE\s+"?customer_order_data/i.test(sql))await this.g.checkpoint();return result;}}
class Client extends AbstractSQLTeaQLClient{constructor(driver:ObservedDriver){super(driver,{});}}
async function edit(context:UserContext,g:Gate,r:any){
 const roots=await Q.commercePlatforms().withTenantKeyIs('TENANT-A').limit(2).comment('Resolve trusted stress tenant').purpose(REASON).executeForList(context);assert.equal(roots.length,1);
 const orders=await Q.customerOrders().filterByCommercePlatform(Number(E.commercePlatform(roots[0]).id().eval())).withBuyerReferenceIs(r.buyer).withOrderNumberIs(r.orderNumber).selectOrderItemListWith(Q.orderItems().limit(2)).limit(2).comment('Load complete bounded Order and item').purpose(REASON).executeForList(context);assert.equal(orders.length,1);const o=orders[0],items=o.orderItemList();assert.equal(items.length,1);const i=items[0];
 const result:any={originalOrderVersion:Number(E.customerOrder(o).version().eval()),originalItemVersion:Number(E.orderItem(i).version().eval())};
 if(r.cohort){publish('preloaded',result);await wait('cohort-release');}
 o.updateOrderNote(r.token);i.updateProductName(r.token);
 try{await o.auditAs(REASON).save(context);result.outcome='COMMITTED';}catch(error:any){const text=String(error),lower=text.toLowerCase();result.outcome=error.name==='AbortError'?'CANCELLED':text.includes('ORDER_STRESS_PROVIDER_ABORT')?'PROVIDER_FAILED':!['busy','locked','timeout'].some(w=>lower.includes(w))&&['version','optimistic','conflict','stale','authoritative persisted state'].some(w=>lower.includes(w))?'CONFLICT':'ERROR';result.error=text;result.type=error.name;}return result;
}
async function worker(context:UserContext,g:Gate){publish('ready',{pid:process.pid,providerIdentity:'retained-driver'});for(let n=0;;n++){await wait(n+'.command.json');const r=JSON.parse(fs.readFileSync(path.join(folder,n+'.command.json'),'utf8'));let result:any={};if(r.action==='edit'){g.mode=r.mode;g.calibrate=Boolean(r.calibrate);g.tasks++;g.started++;const task=edit(context,g,r);try{result=await task;}finally{g.tasks--;g.finished++;}}if(r.action==='close')await g.driver.close();publish(n+'.result',{...result,pid:process.pid,metrics:g.metrics(),closed:r.action==='close'});if(r.action==='close')break;}}
async function main(){const phase=process.argv[2],g=new Gate(),driver=new ObservedDriver(process.env.ORDER_DATABASE!,g);await driver.query('PRAGMA journal_mode=DELETE');const provider=new Client(driver);provider.install(GENERATED_RUNTIME_MODULE);const context=new UserContext().insertResource('dataService',provider);if(['bootstrap','seed'].includes(phase))await context.ensureSchema();if(phase==='seed')await seed(context);else if(phase==='stress')await worker(context,g);else if(phase!=='bootstrap')throw new Error('Unknown phase');await driver.close();console.log('ORDER_OK phase='+phase);}
main().catch(e=>{console.error(e);process.exitCode=1;});
