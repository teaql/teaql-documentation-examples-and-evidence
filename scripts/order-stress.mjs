import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {performance} from 'node:perf_hooks';
export const stressBase=path.resolve(import.meta.dirname,'../static/examples/order/p2-stress');
export const stressCatalog=JSON.parse(fs.readFileSync(path.join(stressBase,'scenario-catalog.json')));
const sleep=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)));
const read=f=>JSON.parse(fs.readFileSync(f));
export function checkStressSnapshot(seed,actual,ledger){
 assert.deepEqual(Object.keys(actual),Object.keys(seed));
 for(const key of ['roots','statuses','inventory','reservations'])assert.deepEqual(actual[key],seed[key],`Unrelated ${key} changed`);
 assert.equal(actual.orders.length,seed.orders.length);assert.equal(actual.items.length,seed.items.length);
 const root=seed.roots.find(r=>r.tenant_key==='TENANT-A');
 const commits=ledger.filter(r=>r.outcome==='COMMITTED');
 for(const original of seed.orders){
  const updates=original.commerce_platform===root.id?commits.filter(r=>r.buyer===original.buyer_reference&&r.orderNumber===original.order_number):[];
  updates.sort((a,b)=>a.originalOrderVersion-b.originalOrderVersion);
  const item=seed.items.find(i=>i.customer_order===original.id),order=actual.orders.find(o=>o.id===original.id),line=actual.items.find(i=>i.id===item.id);
  assert(order&&line);const expectedOrder={...original},expectedItem={...item};
  for(const [n,entry] of updates.entries()){assert.equal(entry.originalOrderVersion,original.version+n,'Duplicate or missing committed Order version');assert.equal(entry.originalItemVersion,item.version+n,'Duplicate or missing committed item version');}
  if(updates.length){expectedOrder.version+=updates.length;expectedItem.version+=updates.length;expectedOrder.order_note=updates.at(-1).token;expectedItem.product_name=updates.at(-1).token;for(const k of ['update_time','updated_at']){if(k in original)expectedOrder[k]=order[k];if(k in item)expectedItem[k]=line[k];}}
  assert.deepEqual(order,expectedOrder,`Order ${original.buyer_reference}/${original.order_number} diverged from committed ledger`);assert.deepEqual(line,expectedItem,`Item ${item.id} diverged from committed ledger`);
 }
}
export function checkStressMetrics(metrics,{held=false,closed=false,warm=null,language}={}){
 assert(Number.isSafeInteger(metrics.fd)&&metrics.fd>0,'Real native FD gauge required');
 assert.equal(metrics.activeTransactions,held?1:0);assert.equal(metrics.activeTasks,held?1:0);
 if(!held)assert.equal(metrics.startedTasks,metrics.finishedTasks,'All request futures/tasks must be joined');
 if(metrics.leasedConnections!==undefined)assert.equal(metrics.leasedConnections,held?1:0);
 if(metrics.waitingConnections!==undefined)assert.equal(metrics.waitingConnections,0);
 if(metrics.executorQueued!==undefined)assert.equal(metrics.executorQueued,0);
 if(!held&&metrics.executorActive!==undefined)assert.equal(metrics.executorActive,0);
 if(language==='python'&&!held)assert.equal(metrics.openConnections,0);
 if(metrics.createdTransactions!==undefined&&!held)assert.equal(metrics.createdTransactions,metrics.disposedTransactions);
 if(warm){assert(metrics.fd<=warm.fd+stressCatalog.fdGrowthTolerance,'FD growth exceeded warmed plateau tolerance');if(metrics.activeResources){const counts=items=>items.reduce((m,k)=>(m[k]=(m[k]??0)+1,m),{}),before=counts(warm.activeResources),after=counts(metrics.activeResources);for(const [kind,count]of Object.entries(after))assert(count<=(before[kind]??0)+2,'Node active resource category grew: '+kind);}if(metrics.goroutines!==undefined)assert(metrics.goroutines<=warm.goroutines+2,'Go goroutine growth exceeded warmed plateau');if(metrics.threads!==undefined)assert(metrics.threads<=warm.threads+2,'Python thread growth exceeded warmed plateau');}
 if(closed){assert.equal(metrics.openConnections,0);if(language==='java'){assert.equal(metrics.providerClosed,true);assert.equal(metrics.executorTerminated,true);}if(['rust','swift'].includes(language))assert.equal(metrics.providerReleased,true);if(language==='dotnet')assert.equal(metrics.connectionState,'Closed');}
}
export async function verifyOrderStress({language,dir,fixtures,command,launch,app,env,python,profile='soak'}){
 const workload=stressCatalog.profiles[profile];assert(workload,'Unknown stress profile');const base=path.join(fixtures,'p2-stress'),folder=fs.mkdtempSync(path.join(dir,'stress-rounds-')),database=path.join(folder,'stress.sqlite'),jobs=[],workers=[],checkpoints=[],probes=[],ledger=[],samples=[],errors=[];let baseline,calibration,cohort,durationMs;
 const native=(name,phase,extra={})=>{const[exe,args]=launch(language,phase,database);return command(`${language}-stress-${name}-native`,exe,args,app,{...env,ORDER_FIXTURE:path.join(base,'fixture.json'),ORDER_DATABASE:database,ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${database}`:database,...extra});};
 const oracle=async(name,phase='check')=>{const snapshot=JSON.parse(await command(`${language}-stress-${name}-database`,python,[path.join(base,'check_database.py'),database,phase]));checkpoints.push({phase:name,database:path.relative(dir,database),snapshot});return snapshot;};
 const probe=async(name,expected)=>{const result=JSON.parse(await command(`${language}-stress-${name}-probe`,python,[path.join(base,'install_fault.py'),database,'probe']));assert.equal(result.writeLock,expected);probes.push({phase:name,...result});return result;};
 const wait=async(file,job)=>{const end=performance.now()+90000;while(!fs.existsSync(file)){assert(!job?.done,`Native process exited before protocol file ${file}: ${job?.error?.message??''}`);assert(performance.now()<end,`Stress protocol timeout ${file}`);await sleep(2);}return read(file);};
 const send=(w,request)=>{const seq=w.next++,p=path.join(w.folder,seq+'.command'),startedAt=new Date().toISOString();fs.writeFileSync(p+'.tmp',JSON.stringify(request));fs.renameSync(p+'.tmp',p+'.json');return wait(path.join(w.folder,seq+'.result.json'),w.job).then(result=>{assert.equal(result.pid,w.ready.pid,'Retained process identity changed');checkStressMetrics(result.metrics,{closed:request.action==='close',warm:w.warm,language});const sample={worker:w.id,seq,phase:request.phase,startedAt,finishedAt:new Date().toISOString(),...result};samples.push(sample);if(request.action==='edit'){const row={...request,worker:w.id,seq,...result};delete row.metrics;ledger.push(row);const expected=request.mode==='normal'?['COMMITTED','CONFLICT']:request.mode==='cancel'?['CANCELLED']:['PROVIDER_FAILED'];assert(expected.includes(row.outcome),`${language}/${w.id}/${request.phase}/${request.index}: ${row.outcome}: ${row.error}`);if(!['load','prime'].includes(request.phase))assert.equal(row.outcome,request.mode==='normal'?'COMMITTED':'CANCELLED');}return result;});};
 const edit=(w,phase,index,mode='normal',extras={})=>({action:'edit',phase,index,mode,buyer:phase==='recovery'||mode!=='normal'?'BUYER-B':'BUYER-A',orderNumber:phase==='load'&&mode==='normal'&&index%2===0?'ORD-STOCK-001':`ORD-STOCK-00${w.id+1}`,token:`STRESS-${mode==='provider'?'PROVIDER-':''}${phase.toUpperCase()}-${w.id}-${index}`,...extras});
 const checkpoint=async name=>{checkStressSnapshot(baseline,await oracle(name),ledger);await probe(name,'available');};
 try{
  assert((await native('bootstrap','bootstrap')).includes('ORDER_OK phase=bootstrap'));await oracle('bootstrap','bootstrap');assert((await native('seed','seed')).includes('ORDER_OK phase=seed'));baseline=await oracle('seed','seed');
  await command(`${language}-stress-setup`,python,[path.join(base,'install_fault.py'),database,'install']);
  for(let id=0;id<workload.workers;id++){const wf=path.join(folder,'worker-'+id);fs.mkdirSync(wf);const job={done:false};job.promise=native('worker-'+id,'stress',{ORDER_STRESS_FOLDER:wf}).then(log=>{job.done=true;job.log=log;},error=>{job.done=true;job.error=error;});jobs.push(job);workers.push({id,folder:wf,next:0,job,ready:await wait(path.join(wf,'ready.json'),job)});}
  assert.equal(new Set(workers.map(w=>w.ready.pid)).size,4);
  const cal=send(workers[0],edit(workers[0],'calibration',0,'cancel',{calibrate:true}));cal.catch(()=>{});
  calibration=await wait(path.join(workers[0].folder,'held.json'),workers[0].job);checkStressMetrics(calibration,{held:true,language});assert.deepEqual(await oracle('calibration-held'),baseline);await probe('calibration-held','held');fs.writeFileSync(path.join(workers[0].folder,'held-release'),'parent-release');await cal;await checkpoint('calibration-released');
  for(let n=0;n<workload.warmup;n++)await Promise.all(workers.map(w=>send(w,edit(w,'warmup',n))));
  // Warm every error path before recording resource plateau (JIT/assembly loading is not a leak).
  for(const [index,mode] of ['cancel','provider'].entries())await Promise.all(workers.map(w=>send(w,edit(w,'prime',index,mode))));
  const prime=workers.map(w=>send(w,edit(w,'prime',2,'normal',{orderNumber:'ORD-STOCK-001',cohort:true})));for(const p of prime)p.catch(()=>{});
  await Promise.all(workers.map(w=>wait(path.join(w.folder,'preloaded.json'),w.job)));checkStressSnapshot(baseline,await oracle('prime-cohort-preloaded'),ledger);for(const w of workers)fs.writeFileSync(path.join(w.folder,'cohort-release'),'parent-release');await Promise.all(prime);
  for(const w of workers){fs.unlinkSync(path.join(w.folder,'preloaded.json'));fs.unlinkSync(path.join(w.folder,'cohort-release'));w.warm=(await send(w,{action:'sample',phase:'warmup-baseline'})).metrics;}await checkpoint('warmed');
  const start=performance.now(),startedAt=new Date().toISOString();
  for(let n=0;n<workload.operations;n++){
   await sleep(start+n*workload.intervalMs-performance.now());const mode=n%12===0?'cancel':n%12===1?'provider':'normal';const pending=workers.map(w=>send(w,edit(w,'load',n,mode,{cohort:n===2})));for(const p of pending)p.catch(()=>{});
   if(n===2){cohort=await Promise.all(workers.map(w=>wait(path.join(w.folder,'preloaded.json'),w.job)));assert.equal(new Set(cohort.map(v=>v.originalOrderVersion)).size,1);assert.equal(new Set(cohort.map(v=>v.originalItemVersion)).size,1);checkStressSnapshot(baseline,await oracle('cohort-preloaded'),ledger);for(const w of workers)fs.writeFileSync(path.join(w.folder,'cohort-release'),'parent-release');}
   await Promise.all(pending);
   if((n+1)%60===0)console.log(`Order stress ${language}: ${n+1}/${workload.operations} rounds`);
  }
  while(performance.now()<start+workload.minimumDurationMs)await sleep(Math.ceil(start+workload.minimumDurationMs-performance.now()));durationMs=performance.now()-start;
  const finishedAt=new Date().toISOString();await checkpoint('drained');
  for(let n=0;n<4;n++){await sleep(workload.cooldownMs/4);await Promise.all(workers.map(w=>send(w,{action:'sample',phase:'cooldown',index:n})));}await checkpoint('cooled');
  for(let n=0;n<workload.recovery;n++)await Promise.all(workers.map(w=>send(w,edit(w,'recovery',n))));await checkpoint('recovered');
  await Promise.all(workers.map(w=>send(w,{action:'close',phase:'closed'})));await Promise.all(jobs.map(j=>j.promise));for(const j of jobs){if(j.error)throw j.error;assert(j.log.includes('ORDER_OK phase=stress'));assert(j.log.includes(stressCatalog.auditReason));assert(/UPDATE\s+["`]?customer_order_data/i.test(j.log));assert(/UPDATE\s+["`]?order_item_data/i.test(j.log));}await checkpoint('closed');
  const load=ledger.filter(r=>r.phase==='load');assert.equal(load.length,4*workload.operations);assert(load.filter(r=>r.outcome==='CONFLICT').length>=3);assert.equal(load.filter(r=>r.outcome==='CANCELLED').length,workload.operations/12*4);assert.equal(load.filter(r=>r.outcome==='PROVIDER_FAILED').length,workload.operations/12*4);assert(durationMs>=workload.minimumDurationMs);
  fs.writeFileSync(path.join(folder,'timing.json'),JSON.stringify({startedAt,finishedAt,durationMs,loadOperations:load.length},null,2)+'\n');
 }catch(error){errors.push(error.stack??error.message);}
 finally{for(const w of workers)if(!w.job.done){for(const name of ['held-release','cohort-release'])fs.writeFileSync(path.join(w.folder,name),'failure-release');if(errors.length){try{process.kill(w.ready.pid,'SIGTERM');}catch{}}}}
 if(errors.length)await Promise.all(jobs.map(j=>j.promise));
 const result={status:errors.length?'FAIL':'PASS',passed:errors.length?0:1,total:1,profile,workload,durationMs,folder:path.relative(dir,folder),workers:workers.map(w=>({id:w.id,ready:w.ready,warm:w.warm})),calibration,cohort,checkpoints,probes,ledger,samples,errors};fs.writeFileSync(path.join(folder,'run.json'),JSON.stringify(result,null,2)+'\n');return result;
}
