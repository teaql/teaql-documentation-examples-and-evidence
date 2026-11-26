import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
import {expectedStockSnapshot} from './order-stock.mjs';
export const faultsBase=path.resolve(import.meta.dirname,'../static/examples/order/p2-faults'),faultsCatalog=JSON.parse(fs.readFileSync(path.join(faultsBase,'scenario-catalog.json')));
export const faultRuns=[{id:'pre-cancel',mode:'pre-cancel'},{id:'control',mode:'control'},...['cancel','provider','commit'].flatMap(mode=>Array.from({length:3},(_,n)=>({id:mode+'-'+(n+1),mode})))];
export function parseFaults(log){assert(log.includes('ORDER_OK phase=fault'));const lines=log.split(/\r?\n/).filter(l=>l.startsWith('ORDER_FAULT_RESULT '));assert.equal(lines.length,1);return JSON.parse(lines[0].slice(19));}
export function checkFaultsResult(result,mode){assert.equal(result.mode,mode);assert.equal(result.sameProvider,true);assert.equal(result.sameContext,true);assert.equal(result.tasksJoined,true);assert(Number.isSafeInteger(result.first.pid)&&result.first.pid>0);const expected={control:'RESERVED','pre-cancel':'CANCELLED',cancel:'CANCELLED',provider:'PROVIDER_FAILED',commit:'COMMIT_FAILED'}[mode];assert.equal(result.first.code,expected);assert.equal(result.recovery.code,mode==='control'?'REPLAY':'RESERVED');assert(result.recovery.receiptId>0);assert.equal(result.recovery.conflicts,0);if(mode==='control')assert.equal(result.recovery.receiptId,result.first.result.receiptId);if(['cancel','pre-cancel'].includes(mode))assert(/cancel|abort|interrupt/i.test((result.first.type??'')+' '+(result.first.error??'')));if(mode==='provider')assert(JSON.stringify(result.first).includes(faultsCatalog.providerFault));if(mode==='commit')assert(/busy|locked/i.test(result.first.error));}
export function checkFaultsLog(log,result){assert(log.includes('ORDER_FAULT_BEGIN'));const first=log.slice(log.indexOf('ORDER_FAULT_BEGIN'),log.indexOf('ORDER_FAULT_RECOVERY'));if(result.mode==='pre-cancel'){assert(!/UPDATE\s+|INSERT\s+INTO|\bSELECT\b/i.test(first));return;}for(const table of ['commerce_platform','customer_order','inventory'])assert(new RegExp('UPDATE\\s+["`]?'+table+'_data','i').test(first),`Require real ${table} update before fault`);if(['provider','commit','control'].includes(result.mode))assert(/INSERT\s+INTO\s+["`]?stock_reservation_data/i.test(first)||first.includes('stock_reservation_data')&&first.includes(faultsCatalog.providerFault));if(result.mode==='cancel')assert(!/INSERT\s+INTO\s+["`]?stock_reservation_data/i.test(first),'Cancel before receipt insert');assert(first.includes('Reserve Order inventory atomically'));}
export async function verifyOrderFaults({language,dir,fixtures,command,launch,app,env,python}){
 const base=path.join(fixtures,'p2-faults'),folder=fs.mkdtempSync(path.join(dir,'faults-rounds-')),database=path.join(folder,'seed.sqlite'),checkpoints=[],runs=[],errors=[];let seed;
 const native=(name,phase,db=database,extra={})=>{const [exe,args]=launch(language,phase,db);return command(`${language}-faults-${name}-native`,exe,args,app,{...env,ORDER_FIXTURE:path.join(base,'fixture.json'),...extra,ORDER_DATABASE:db,ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${db}`:db});};
 const oracle=async(name,phase,db=database)=>{const snapshot=JSON.parse(await command(`${language}-faults-${name}-database`,python,[path.join(base,'check_database.py'),db,phase]));checkpoints.push({phase:name,database:path.relative(dir,db),snapshot});return snapshot;};
 const setup=(name,db,op)=>command(`${language}-faults-${name}-${op}`,python,[path.join(base,'install_fault.py'),db,op]);
 const waitFile=async(file,job)=>{const end=Date.now()+45000;while(!fs.existsSync(file)){if(job.done)throw new Error(`Native process ended before ${file}: ${job.error?.message??''}`);assert(Date.now()<end,`Native fault barrier timeout: ${file}`);await new Promise(r=>setTimeout(r,15));}return JSON.parse(fs.readFileSync(file));};
 try{
  assert((await native('bootstrap','bootstrap')).includes('ORDER_OK phase=bootstrap'));await oracle('bootstrap','bootstrap');assert((await native('seed','seed')).includes('Seed stock reservation fixture'));seed=await oracle('seed','seed');fs.writeFileSync(path.join(folder,'baseline.json'),JSON.stringify(seed));
  for(const spec of faultRuns){const run={...spec,status:'FAIL'};runs.push(run);const db=path.join(folder,spec.id+'.sqlite'),barrier=path.join(folder,spec.id+'-barrier');fs.mkdirSync(barrier);
   await command(`${language}-faults-${spec.id}-clone`,python,['-c','import sqlite3,sys;from pathlib import Path;s=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True);d=sqlite3.connect(sys.argv[2]);s.backup(d);d.close();s.close()',database,db]);await setup(spec.id,db,'journal');if(spec.mode==='provider')await setup(spec.id,db,'install');run.before=await oracle(spec.id+'-before','check',db);assert.deepEqual(run.before,seed);
   const job={done:false};const promise=native(spec.id,'fault',db,{ORDER_FAULT_MODE:spec.mode,ORDER_FAULT_BARRIER:barrier}).then(log=>{job.done=true;return {log};},error=>{job.done=true;job.error=error;return {error};});let reader;
   try{
    if(spec.mode!=='pre-cancel'){
     run.ready=await waitFile(path.join(barrier,'ready.json'),job);assert.equal(run.ready.mode,spec.mode);run.held=await oracle(spec.id+'-held','check',db);assert.deepEqual(run.held,seed);run.lockHeld=JSON.parse(await setup(spec.id+'-held',db,'probe'));assert.equal(run.lockHeld.writeLock,'held');
     if(spec.mode==='commit'){
      const ready=path.join(barrier,'reader.ready');reader=commandReader({python,db,ready,release:path.join(barrier,'reader.release'),folder,language,id:spec.id});await waitFile(ready,{done:false});
     }
     fs.writeFileSync(path.join(barrier,spec.mode==='cancel'?'cancel':'release'),'parent-release');
    }
    run.first=await waitFile(path.join(barrier,'failed.json'),job);run.failed=await oracle(spec.id+'-failed','check',db);expectedStockSnapshot(seed,run.failed,spec.mode==='control'?[{session:'a',request:faultsCatalog.request}]:[]);
    if(reader){fs.writeFileSync(path.join(barrier,'reader.release'),'parent-release');run.reader=await reader;assert.equal(run.reader.exitCode,0);}
    run.lockReleased=JSON.parse(await setup(spec.id+'-released',db,'probe'));assert.equal(run.lockReleased.writeLock,'available');if(spec.mode==='provider')await setup(spec.id,db,'remove');
    fs.writeFileSync(path.join(barrier,'recovery'),'parent-release');const completed=await promise;if(completed.error)throw completed.error;run.result=parseFaults(completed.log);assert.deepEqual(run.result.first,run.first);checkFaultsResult(run.result,spec.mode);checkFaultsLog(completed.log,run.result);run.after=await oracle(spec.id+'-after','check',db);expectedStockSnapshot(seed,run.after,[{session:'a',request:faultsCatalog.request}]);run.status='PASS';fs.writeFileSync(path.join(folder,spec.id+'-run.json'),JSON.stringify(run,null,2)+'\n');
   }finally{for(const name of ['release','cancel','reader.release','recovery'])if(!fs.existsSync(path.join(barrier,name)))fs.writeFileSync(path.join(barrier,name),'failure-release');if(reader)await reader;await promise;}
  }
 }catch(error){errors.push(error.stack??error.message);}
 return {status:errors.length?'FAIL':'PASS',passed:errors.length?0:1,total:1,cases:{'transaction-lifecycle':{status:errors.length?'FAIL':'PASS',runs}},checkpoints,errors};
}
function commandReader({python,db,ready,release,folder,language,id}){
 const file=path.join(folder,id+'-reader.log'),fd=fs.openSync(file,'w'),startedAt=new Date().toISOString();const args=['-u','-c',`import sqlite3,sys,time,json,os
from pathlib import Path
c=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True,timeout=0)
assert c.execute('pragma journal_mode').fetchone()[0]=='delete'
c.execute('BEGIN');c.execute('SELECT * FROM commerce_platform_data').fetchall()
p=Path(sys.argv[2]);t=p.with_suffix('.tmp');t.write_text(json.dumps({'pid':os.getpid(),'readLock':'held'}));t.replace(p)
end=time.monotonic()+45
while not Path(sys.argv[3]).exists():
 assert time.monotonic()<end,'Reader release timeout'
 time.sleep(.01)
c.rollback();c.close();print('READER_RELEASED')`,db,ready,release];
 const child=spawn(python,args,{stdio:['ignore',fd,fd]});return new Promise(resolve=>{child.once('error',error=>{fs.closeSync(fd);resolve({exitCode:null,error:error.message});});child.once('close',(exitCode,signal)=>{fs.closeSync(fd);resolve({executable:python,args,exitCode,signal,startedAt,finishedAt:new Date().toISOString(),log:path.basename(file)});});});
}
