import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nativeReceiptPath,nativeRuntimeIds} from './order-native-contract.mjs';
import {p1ReceiptPath} from './order-p1-contract.mjs';
import {completionReceiptPath,validateCompletionRun,validateCompletionReceipt} from './order-completion-contract.mjs';
const site=path.resolve(import.meta.dirname,'..'),base=path.join(site,'static/examples/order');
const read=file=>JSON.parse(fs.readFileSync(file));
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const target=path.join(site,completionReceiptPath);
if(process.argv.includes('--check')) {
  validateCompletionReceipt(read(target),site);console.log('Order complete P1: 91/91, SQLite 7/7, 525 independent checkpoints; historical receipts preserved.');
} else {
  assert(!fs.existsSync(target),'Never overwrite a dated Order receipt');
  const source=path.resolve(process.argv[2]||'artifacts/order/2026-10-27');
  const fixture=read(path.join(base,'fixture.json')),expectations=read(path.join(base,'expectations.json'));
  const schoolPath='static/examples/school/advanced/verification-transactions-2026-10-27.json',school=read(path.join(site,schoolPath));
  const logDirectory='static/examples/order/p1-complete/evidence/native-2026-10-27';
  const baseline=file=>({path:file,sha256:hash(path.join(site,file))});
  const receipt={schemaVersion:1,stage:'order-p1-complete-native-sqlite-verified',verifiedAt:new Date().toISOString(),
    passedAssertions:91,totalAssertions:91,newP1Assertions:14,passedDatabases:7,databaseCheckpoints:525,provider:'SQLite',logDirectory,
    firstFlowBaseline:baseline(nativeReceiptPath),concurrencyBaseline:baseline(p1ReceiptPath),schoolBaseline:baseline(schoolPath),inputs:{},evidence:{},runtimes:{},publishedFailures:[]};
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key);
    const build=read(path.join(dir,'complete-build.json')),verification=read(path.join(dir,'complete-verification.json'));
    validateCompletionRun(build,verification,{fixture,expectations,readLog:file=>fs.readFileSync(path.join(source,file)),readBarrier:file=>fs.readFileSync(path.join(dir,file))});
    for(const [file,digest] of Object.entries(build.inputs)) {assert.equal(hash(path.join(site,file)),digest);receipt.inputs[file]=digest;}
    for(const [file,digest] of Object.entries(build.applicationSources)) {
      const relative=`static/examples/order/p1-complete/native/${language}/${file}`;assert.equal(hash(path.join(site,relative)),digest);receipt.inputs[relative]=digest;
    }
    receipt.runtimes[language]={generation:read(path.join(dir,'generation.json')),build,verification,schoolQualification:school.runtimes[language].verification.qualification};
  }
  const capture=(file,relative)=>{
    const destination=path.join(site,logDirectory,relative);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(file,destination);receipt.evidence[path.join(logDirectory,relative)]=hash(destination);
  };
  for(const file of fs.readdirSync(source))if(/^complete-.*\.(log|json)$/.test(file))capture(path.join(source,file),file);
  function captureRounds(folder,relative) {
    for(const item of fs.readdirSync(folder,{withFileTypes:true})) {
      const file=path.join(folder,item.name),name=path.join(relative,item.name);
      if(item.isDirectory())captureRounds(file,name);else if(!/sqlite/.test(item.name))capture(file,name);
    }
  }
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key);
    for(const file of fs.readdirSync(dir)) {
      if(/^complete-rounds-/.test(file))captureRounds(path.join(dir,file),key+'/'+file);
      else if(/^complete-.*\.json$/.test(file)||['generation.json','generated-files.json','generator-supplement.json'].includes(file))capture(path.join(dir,file),key+'/'+file);
    }
    const rounds=new Set(['stale-order','concurrent-same','concurrent-distinct'].flatMap(id=>receipt.runtimes[language].verification.cases[id].rounds.map(r=>r.database.split(path.sep)[0])));
    for(const folder of rounds)captureRounds(path.join(dir,folder),key+'/'+folder);
    if(language==='typescript') {
      const failures=fs.readdirSync(dir).filter(f=>/^complete-verification-\d+\.json$/.test(f)).map(file=>({file,data:read(path.join(dir,file))})).filter(r=>r.data.status==='FAIL'&&r.data.runtimeSource?.kind==='release');
      assert(failures.length,'Keep the published TypeScript failure before recording workspace PASS');
      const failure=failures.at(-1);
      const releaseBuild=fs.readdirSync(dir).filter(f=>/^complete-build-\d+\.json$/.test(f)).find(file=>{
        const build=read(path.join(dir,file));return build.runtimeSource?.kind==='release'&&JSON.stringify(build.executionFiles)===JSON.stringify(failure.data.executionFiles);
      });assert(releaseBuild);
      receipt.publishedFailures.push({runtime:language,verification:path.join(logDirectory,key,failure.file),build:path.join(logDirectory,key,releaseBuild)});
    }
  }
  function bind(directory) {
    for(const item of fs.readdirSync(directory,{withFileTypes:true})) {
      const file=path.join(directory,item.name);if(item.isDirectory())bind(file);else receipt.inputs[path.relative(site,file)]=hash(file);
    }
  }
  bind(path.join(base,'p1-complete/discovery'));
  for(const file of ['scripts/order-completion-contract.mjs','scripts/write-order-completion-evidence.mjs','static/examples/order/p1-complete/execution-notes.json'])receipt.inputs[file]=hash(path.join(site,file));
  validateCompletionReceipt(receipt,site);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(receipt,null,2)+'\n');
  console.log(`Wrote ${completionReceiptPath}: 91/91, SQLite 7/7.`);
}
