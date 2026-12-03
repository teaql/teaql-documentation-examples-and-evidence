import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isolationCatalog,isolationFixture,resolveProbe,parseIsolation,checkIsolationResult,checkIsolationSQL,expectedIsolationSnapshot} from '../../../scripts/order-isolation.mjs';
const root=process.cwd(),base=path.join(root,'static/examples/order/p2-isolation'),output=path.join(root,'artifacts/cpp-alignment/order-isolation',process.argv[2]);
assert(process.argv[2]&&/^(public|source)-full-[0-9]+$/.test(process.argv[2]));fs.mkdirSync(output);
const build=process.argv[2].startsWith('source-')?'build-source-guard':'build';
const binary=path.join(root,'.alignment/cache/order-isolation/workspace',build,'cpp_app_console/teaql_order_isolation');
const python=process.env.PYTHON||'python3',records=[],steps=[];
const nativeChecker=path.join(root,'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/order/isolation/check_database.py');
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const write=(name,value)=>fs.writeFileSync(path.join(output,name),JSON.stringify(value,null,2)+'\n');
async function command(name,args,extra={}){
 const file=path.join(output,name+'.log'),fd=fs.openSync(file,'wx');
 const result=await new Promise(resolve=>{
  const p=spawn(args[0],args.slice(1),{cwd:root,env:{...process.env,...extra},stdio:['ignore',fd,fd],detached:true});
  const timer=setTimeout(()=>{try{process.kill(-p.pid,'SIGTERM');}catch{}},120000),kill=setTimeout(()=>{try{process.kill(-p.pid,'SIGKILL');}catch{}},125000);
  p.once('error',error=>{clearTimeout(timer);clearTimeout(kill);resolve({exitCode:null,error:String(error)});});
  p.once('close',(exitCode,signal)=>{clearTimeout(timer);clearTimeout(kill);resolve({exitCode,signal});});
 });fs.closeSync(fd);records.push({name,args,...result,log:name+'.log',sha256:hash(file)});write('commands.json',records);return {...result,text:fs.readFileSync(file,'utf8')};
}
const native=(name,phase,database,input,token)=>command(name,[binary,phase,database,input,...(token===undefined?[]:[token])],{TEAQL_LOG_ENDPOINT:'stdout',TEAQL_LOG_FORMAT:'json'});
const seedDb=path.join(output,'seed.sqlite'),fixture=path.join(base,'fixture.json');
for(const phase of ['bootstrap','seed']){
 const result=await native(phase,phase,seedDb,fixture);assert.equal(result.exitCode,0,result.text);
 const sql=await command(phase+'-sql',[python,path.join(base,'check_database.py'),seedDb,phase]);assert.equal(sql.exitCode,0,sql.text);
}
const seed=JSON.parse(fs.readFileSync(path.join(output,'seed-sql.log'))),seedHash=hash(seedDb);write('baseline.json',seed);
for(const [label,options] of [['ordinary',[]],['optimized',['-O']]]){const checked=await command('seed-native-sql-'+label,[python,...options,nativeChecker,seedDb,fixture]);assert.equal(checked.exitCode,0,checked.text);if(label==='ordinary')write('native-baseline.json',JSON.parse(checked.text));else assert.deepEqual(JSON.parse(checked.text),JSON.parse(fs.readFileSync(path.join(output,'native-baseline.json'))));}
function jsonLines(log,prefix){return log.split('\n').filter(line=>line.startsWith(prefix)).map(line=>JSON.parse(line.slice(prefix.length)));}
function cppSQL(log,step){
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
for(const template of [...isolationCatalog.probes,{id:'cache-switch',code:'OK',phase:'cache'}]){
 const step=resolveProbe(template,seed),entry={...step,status:'FAIL',errors:[]};steps.push(entry);
 let database=seedDb;
 if(step.mutation){database=path.join(output,step.id+'.sqlite');const copy=await command(step.id+'-clone',[python,'-c','import sqlite3,sys;from pathlib import Path;s=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True);t=sqlite3.connect(sys.argv[2]);s.backup(t);t.close();s.close()',seedDb,database]);assert.equal(copy.exitCode,0,copy.text);}
 const req=path.join(output,step.id+'-request.json');write(step.id+'-request.json',step.request??{});write(step.id+'-spec.json',step);
 const phase=step.phase??'request',result=await native(step.id,phase,database,req,step.session);
 try{assert.equal(result.exitCode,0,result.text);entry.result=parseIsolation(result.text,phase);checkIsolationResult(entry.result,seed,step);write(step.id+'-result.json',entry.result);}catch(e){entry.errors.push('original-result: '+e.message);}
 try{cppSQL(result.text,step);}catch(e){entry.errors.push('strict-native-SQL-context-audit: '+e.message);}
 // Keep the historical log parser result too; its auditReason field spelling is
 // not the native structured audit_reason field checked above.
 try{checkIsolationSQL(result.text,step);entry.historicalLogParser={status:'PASS'};}catch(e){entry.historicalLogParser={status:'FAIL',error:e.message};}
 if(entry.result){
  const sql=await command(step.id+'-sql',[python,path.join(base,'check_database.py'),database,'check',path.join(output,'baseline.json'),path.join(output,step.id+'-spec.json'),path.join(output,step.id+'-result.json')]);
  try{assert.equal(sql.exitCode,0,sql.text);entry.after=JSON.parse(sql.text);expectedIsolationSnapshot(seed,entry.after,step);}catch(e){entry.errors.push('original-independent-SQL: '+e.message);}
 }
 if(step.mutation&&entry.after){
  const rb={...step,id:step.id+'-readback',request:{op:'detail',orderId:step.request.orderId},readback:true};write(rb.id+'-request.json',rb.request);write(rb.id+'-spec.json',rb);
  const read=await native(rb.id,'request',database,path.join(output,rb.id+'-request.json'),step.session);
  try{assert.equal(read.exitCode,0,read.text);entry.readback=parseIsolation(read.text,'request');checkIsolationResult(entry.readback,entry.after,rb);cppSQL(read.text,rb);write(rb.id+'-result.json',entry.readback);}catch(e){entry.errors.push('restart-readback: '+e.message);}
  if(entry.readback){const checked=await command(rb.id+'-sql',[python,path.join(base,'check_database.py'),database,'check',path.join(output,'baseline.json'),path.join(output,rb.id+'-spec.json'),path.join(output,rb.id+'-result.json')]);try{assert.equal(checked.exitCode,0,checked.text);assert.deepEqual(JSON.parse(checked.text),entry.after);}catch(e){entry.errors.push('restart-independent-SQL: '+e.message);}}
 }
 for(const [label,options] of [['ordinary',[]],['optimized',['-O']]]){const checked=await command(step.id+'-native-sql-'+label,[python,...options,nativeChecker,database,fixture,path.join(output,'native-baseline.json'),path.join(output,step.id+'-spec.json')]);try{assert.equal(checked.exitCode,0,checked.text);}catch(e){entry.errors.push('native-all-columns-SQL-'+label+': '+e.message);}}
 assert.equal(hash(seedDb),seedHash,'Original fixture changed');if(!entry.errors.length)entry.status='PASS';write('progress.json',steps);console.log(step.id,entry.status,entry.errors.map(x=>x.slice(0,200)).join(' | '));
}
const receipt={status:steps.every(s=>s.status==='PASS')?'PASS':'FAIL',passed:steps.filter(s=>s.status==='PASS').length,total:steps.length,originalCatalogProbes:isolationCatalog.probes.length,steps,commands:records,binarySha256:hash(binary),runtimeSelection:JSON.parse(fs.readFileSync(path.join(root,'.alignment/cache/order-isolation/workspace',build,'runtime_selection.json'))),seedDatabaseSha256:seedHash};write('receipt.json',receipt);console.log('ORDER_CPP_ISOLATION',receipt.status,receipt.passed+'/'+receipt.total);process.exitCode=receipt.status==='PASS'?0:1;
