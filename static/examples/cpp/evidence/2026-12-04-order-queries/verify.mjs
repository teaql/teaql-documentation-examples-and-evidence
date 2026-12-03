import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {checkBounded,checkExport,checkPageLog,boundedSteps,exportSteps} from '../../../scripts/order-pages.mjs';
import {checkRetained,checkSummary,checkInsightLog,retainedSteps,summarySteps} from '../../../scripts/order-insights.mjs';
const root=process.cwd(),out=path.join(root,'artifacts/cpp-alignment/order-queries');
const cohort=process.argv[2],build=process.argv[3];
assert(['public-v1','source-v1','public-v2','source-v2'].includes(cohort));assert(['build-queries-public','build-queries-source'].includes(build));
const consumer=path.join(root,'.alignment/cache/order-reader/order/workspace'),binary=path.join(consumer,build,'cpp_app_console/teaql_order_queries');
const dir=path.join(out,cohort);fs.mkdirSync(dir);const records=[];
const hash=data=>createHash('sha256').update(data).digest('hex');
const write=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
async function run(name,args,env={}) {
 const file=path.join(dir,name+'.log'),fd=fs.openSync(file,'wx');const start=new Date().toISOString();
 const result=await new Promise(resolve=>{
  const child=spawn(args[0],args.slice(1),{cwd:root,env:{...process.env,...env},stdio:['ignore',fd,fd],detached:true});
  let terminated=false;const timer=setTimeout(()=>{terminated=true;try{process.kill(-child.pid,'SIGTERM');}catch{}},120000);
  const force=setTimeout(()=>{try{process.kill(-child.pid,'SIGKILL');}catch{}},125000);
  child.once('error',error=>{clearTimeout(timer);clearTimeout(force);resolve({exitCode:null,error:String(error)});});
  child.once('close',(exitCode,signal)=>{clearTimeout(timer);clearTimeout(force);resolve({exitCode,signal,terminated});});
 });fs.closeSync(fd);
 records.push({name,args,environment:env,...result,start,log:path.relative(out,file),sha256:hash(fs.readFileSync(file))});write(path.join(dir,'commands.json'),records);
 return {...result,text:fs.readFileSync(file,'utf8')};
}
const native=(name,phase,db,input)=>run(name,[binary,phase,db,input],{TEAQL_LOG_ENDPOINT:'stdout',TEAQL_LOG_FORMAT:'json'});
const python=process.env.PYTHON||'python3';const suites=[];
for(const suite of ['pages','insights']) {
 const fixture=path.join(root,'static/examples/order/p2-'+suite+'/fixture.json'),db=path.join(dir,suite+'.sqlite');
 const snapper=path.join(root,'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/order/queries/check_database.py');
 const initial=await native(suite+'-seed','seed',db,fixture);assert.equal(initial.exitCode,0,initial.text);
 const snapshotRun=await run(suite+'-seed-sql',[python,snapper,db,fixture]);assert.equal(snapshotRun.exitCode,0,snapshotRun.text);const snapshot=JSON.parse(snapshotRun.text);
 const fileHash=hash(fs.readFileSync(db)),steps=[];
 const groups=suite==='pages'?[['bounded',boundedSteps,checkBounded],['export',exportSteps,checkExport]]:[['retained',retainedSteps,checkRetained],['summary',summarySteps,checkSummary]];
 for(const [kind,inputs,checker] of groups)for(const step of inputs) {
  const name=suite+'-'+kind+'-'+step.id,spec=path.join(dir,name+'-spec.json'),report=path.join(dir,name+'-result.json');write(spec,{kind,...step});
  const output=await native(name,kind,db,spec),entry={kind,id:step.id,status:'FAIL',errors:[]};steps.push(entry);
  try{assert.equal(output.exitCode,0,output.text);const lines=output.text.split('\n').filter(x=>x.startsWith('ORDER_QUERY '));assert.equal(lines.length,1);entry.result=JSON.parse(lines[0].slice(12));write(report,entry.result);}catch(e){entry.errors.push('native: '+e.message);}
  if(entry.result) {
   try{checker(entry.result,snapshot,step);}catch(e){entry.errors.push('original-contract: '+e.message);}
   try{(suite==='pages'?checkPageLog:checkInsightLog)(output.text,kind,step,entry.result);}catch(e){entry.errors.push('original-SQL-log: '+e.message);}
   const oracle=await run(name+'-sql-oracle',[python,path.join(root,'static/examples/order/p2-'+suite,suite==='pages'?'check_page.py':'check_insights.py'),db,spec,report]);
   if(oracle.exitCode!==0)entry.errors.push('independent-SQL-oracle: '+oracle.text);
  }
  const after=await run(name+'-sql-snapshot',[python,snapper,db,fixture]);
  try{assert.equal(after.exitCode,0,after.text);assert.deepEqual(JSON.parse(after.text),snapshot);assert.equal(hash(fs.readFileSync(db)),fileHash);}catch(e){entry.errors.push('unchanged-storage: '+e.message);}
  if(!entry.errors.length)entry.status='PASS';
  write(path.join(dir,'progress.json'),steps);console.log(cohort,name,entry.status,entry.errors.map(x=>x.slice(0,160)).join(' | '));
 }
 suites.push({suite,fixture:path.relative(root,fixture),fixtureSha256:hash(fs.readFileSync(fixture)),database:path.relative(out,db),seedSnapshot:snapshot,seedDatabaseSha256:fileHash,steps});
}
const receipt={cohort,status:suites.every(x=>x.steps.every(s=>s.status==='PASS'))?'PASS':'FAIL',binarySha256:hash(fs.readFileSync(binary)),runtimeSelection:JSON.parse(fs.readFileSync(path.join(consumer,build,'runtime_selection.json'))),suites,commands:records};write(path.join(dir,'receipt.json'),receipt);console.log('ORDER_QUERY_COHORT',cohort,receipt.status);process.exitCode=receipt.status==='PASS'?0:1;
