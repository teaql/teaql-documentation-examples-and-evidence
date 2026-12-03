import assert from 'node:assert/strict';
import {isolationCatalog,isolationFixture} from '../../../../../scripts/order-isolation.mjs';
function jsonLines(log,prefix){return log.split('\n').filter(line=>line.startsWith(prefix)).map(line=>JSON.parse(line.slice(prefix.length)));}
export function checkNativeIsolationSQL(log,step,seed){
 assert(log.includes('ORDER_ISOLATION_BEGIN'));
 const text=log.slice(log.indexOf('ORDER_ISOLATION_BEGIN'));
 const sql=text.split('\n').filter(line=>line.startsWith('{')).map(line=>JSON.parse(line)).filter(row=>row.category==='SQL');
 const contexts=jsonLines(text,'ORDER_TRUSTED_CONTEXT '),policies=jsonLines(text,'ORDER_TRUSTED_POLICY '),audits=jsonLines(text,'ORDER_TRUSTED_AUDIT ');
 if(step.code!=='OK'&&step.code!=='NOT_FOUND'){assert.equal(sql.length,0,'Guard rejection before any provider SQL');assert.equal(contexts.length,0);assert.equal(audits.length,0);return;}
 const actors=step.id==='cache-switch'?isolationCatalog.cacheActors:[step.session];assert.equal(contexts.length,actors.length);
 const orders=sql.filter(row=>/\bFROM\s+customer_order_data\b/i.test(row.sql));assert(orders.length,'Real scoped Order SQL required');
 for(const token of actors){const s=isolationFixture.sessions[token],rootId=seed.roots.find(r=>r.tenant_key===s.tenant).id;assert(contexts.some(c=>c.actor===s.actor&&c.tenant===s.tenant&&c.root===rootId&&c.buyer===s.buyer));assert(policies.some(c=>c.actor===s.actor&&c.root===rootId&&c.buyer===s.buyer));}
 // Validate predicates, not merely field names appearing in the SELECT projection.
 for(const row of orders){const where=row.sql.split(/\bWHERE\b/i).slice(1).join(' WHERE ');assert(where,'Order WHERE required');assert(actors.some(token=>{const s=isolationFixture.sessions[token],id=seed.roots.find(r=>r.tenant_key===s.tenant).id;return new RegExp('\\bcommerce_platform\\s*=\\s*'+id+'\\b').test(where)&&where.includes("buyer_reference = '"+s.buyer+"'");}),'Trusted root and buyer must reach every Order read, including authoritative preloads: '+row.sql);}
 if(step.request?.op==='summary')assert(orders.some(row=>/COUNT\(/i.test(row.sql)&&/SUM\(/i.test(row.sql)));
 const writes=sql.filter(row=>/\b(?:UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+(?:customer_order|order_item|commerce_platform)_data/i.test(row.sql));
 if(step.mutation&&!step.readback){
  assert.equal(writes.length,1);assert.equal(audits.length,1);
  const guards=jsonLines(text,'ORDER_TRUSTED_WRITE_GUARD ');assert.equal(guards.length,1,'Exactly one native write guard');
  for(const row of writes){const where=row.sql.split(/\bWHERE\b/i).slice(1).join(' WHERE ');const trusted=isolationFixture.sessions[step.session],rootId=seed.roots.find(r=>r.tenant_key===trusted.tenant).id;assert(new RegExp('\\bcommerce_platform\\s*=\\s*'+rootId+'\\b').test(where)&&where.includes("buyer_reference = '"+trusted.buyer+"'"),'Atomic native write WHERE requires trusted tenant and buyer: '+row.sql);}
  const s=isolationFixture.sessions[step.session],expectedReason=step.mutation.table==='orders'?'Edit own tenant and buyer Order note':'Edit own tenant and buyer Order item label';
  assert(writes.every(row=>row.audit_reason===expectedReason),'Actual native audit_reason on write');
  assert.equal(audits[0].actor,s.actor);assert.equal(audits[0].id,step.mutation.id);assert.equal(audits[0].entity,step.mutation.table==='orders'?'CustomerOrder':'OrderItem');
 }else{assert.equal(writes.length,0);assert.equal(audits.length,0);}
 if(step.id==='cache-switch'){
  const events=jsonLines(text,'ORDER_ID_STORE_EVENTS ');assert.equal(events.length,1);
  const gets=events[0].filter(e=>e.op==='get'),puts=events[0].filter(e=>e.op==='put');assert.equal(puts.length,3);assert(gets.length>=4);assert.equal(new Set(gets.map(x=>x.key)).size,3);assert(gets.some(x=>x.hit));
 }
}
