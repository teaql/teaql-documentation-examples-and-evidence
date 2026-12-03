import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isolationCatalog,isolationFixture,resolveProbe,parseIsolation,checkIsolationResult,checkIsolationSQL,expectedIsolationSnapshot} from '../../../../../scripts/order-isolation.mjs';
import {checkNativeIsolationSQL as cppSQL} from './native-contract.mjs';
const root=path.resolve(import.meta.dirname,'../../../../..');
assert.equal(process.argv.length,5,'Usage: node verify.mjs NATIVE_BINARY NEW_OUTPUT_DIRECTORY RUNTIME_SELECTION_JSON');
const binary=fs.realpathSync(process.argv[2]),output=path.resolve(process.argv[3]);fs.mkdirSync(output);
const runtimeSelection=JSON.parse(fs.readFileSync(process.argv[4]));
const python=process.env.PYTHON||'python3',records=[],steps=[];
const nativeChecker=path.join(import.meta.dirname,'check_database.py');
const base=path.join(root,'static/examples/order/p2-isolation');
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
for(const template of [...isolationCatalog.probes,{id:'cache-switch',code:'OK',phase:'cache'}]){
 const step=resolveProbe(template,seed),entry={...step,status:'FAIL',errors:[]};steps.push(entry);
 let database=seedDb;
 if(step.mutation){database=path.join(output,step.id+'.sqlite');const copy=await command(step.id+'-clone',[python,'-c','import sqlite3,sys;from pathlib import Path;s=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True);t=sqlite3.connect(sys.argv[2]);s.backup(t);t.close();s.close()',seedDb,database]);assert.equal(copy.exitCode,0,copy.text);}
 const req=path.join(output,step.id+'-request.json');write(step.id+'-request.json',step.request??{});write(step.id+'-spec.json',step);
 const phase=step.phase??'request',result=await native(step.id,phase,database,req,step.session);
 try{assert.equal(result.exitCode,0,result.text);entry.result=parseIsolation(result.text,phase);checkIsolationResult(entry.result,seed,step);write(step.id+'-result.json',entry.result);}catch(e){entry.errors.push('original-result: '+e.message);}
 try{cppSQL(result.text,step,seed);}catch(e){entry.errors.push('strict-native-SQL-context-audit: '+e.message);}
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
  try{assert.equal(read.exitCode,0,read.text);entry.readback=parseIsolation(read.text,'request');checkIsolationResult(entry.readback,entry.after,rb);cppSQL(read.text,rb,seed);write(rb.id+'-result.json',entry.readback);}catch(e){entry.errors.push('restart-readback: '+e.message);}
  if(entry.readback){const checked=await command(rb.id+'-sql',[python,path.join(base,'check_database.py'),database,'check',path.join(output,'baseline.json'),path.join(output,rb.id+'-spec.json'),path.join(output,rb.id+'-result.json')]);try{assert.equal(checked.exitCode,0,checked.text);assert.deepEqual(JSON.parse(checked.text),entry.after);}catch(e){entry.errors.push('restart-independent-SQL: '+e.message);}}
 }
 for(const [label,options] of [['ordinary',[]],['optimized',['-O']]]){const checked=await command(step.id+'-native-sql-'+label,[python,...options,nativeChecker,database,fixture,path.join(output,'native-baseline.json'),path.join(output,step.id+'-spec.json')]);try{assert.equal(checked.exitCode,0,checked.text);}catch(e){entry.errors.push('native-all-columns-SQL-'+label+': '+e.message);}}
 assert.equal(hash(seedDb),seedHash,'Original fixture changed');if(!entry.errors.length)entry.status='PASS';write('progress.json',steps);console.log(step.id,entry.status,entry.errors.map(x=>x.slice(0,200)).join(' | '));
}
const receipt={status:steps.every(s=>s.status==='PASS')?'PASS':'FAIL',passed:steps.filter(s=>s.status==='PASS').length,total:steps.length,originalCatalogProbes:isolationCatalog.probes.length,steps,commands:records,binarySha256:hash(binary),runtimeSelection,runnerSha256:hash(new URL(import.meta.url)),sourceSha256:hash(path.join(import.meta.dirname,'main.cpp')),nativeCheckerSha256:hash(nativeChecker),nativeContractSha256:hash(path.join(import.meta.dirname,'native-contract.mjs')),seedDatabaseSha256:seedHash};write('receipt.json',receipt);console.log('ORDER_CPP_ISOLATION',receipt.status,receipt.passed+'/'+receipt.total);process.exitCode=receipt.status==='PASS'?0:1;
