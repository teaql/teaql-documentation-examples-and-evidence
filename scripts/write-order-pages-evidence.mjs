import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nativeRuntimeIds,nativeReceiptPath} from './order-native-contract.mjs';
import {p1ReceiptPath} from './order-p1-contract.mjs';
import {completionReceiptPath} from './order-completion-contract.mjs';
import {pagesReceiptPath,validatePagesRun,validatePagesReceipt} from './order-pages-contract.mjs';
const site=path.resolve(import.meta.dirname,'..'),base=path.join(site,'static/examples/order');
const read=file=>JSON.parse(fs.readFileSync(file)),hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const target=path.join(site,pagesReceiptPath);
if(process.argv.includes('--check')) {
  validatePagesReceipt(read(target),site);console.log('Order P2 pages: 105/105, SQLite 7/7, 651 independent database checkpoints; historical receipts retained.');
} else {
  assert(!fs.existsSync(target),'Never overwrite a dated Order receipt');
  const source=path.resolve(process.argv[2]||'artifacts/order/2026-10-27');
  const fixture=read(path.join(base,'fixture.json')),expectations=read(path.join(base,'expectations.json'));
  const schoolPath='static/examples/school/advanced/verification-transactions-2026-10-27.json',school=read(path.join(site,schoolPath));
  const logDirectory='static/examples/order/p2-pages/evidence/native-2026-10-27',baseline=file=>({path:file,sha256:hash(path.join(site,file))});
  const receipt={schemaVersion:1,stage:'order-p2-pages-native-sqlite-verified',verifiedAt:new Date().toISOString(),provider:'SQLite',passedAssertions:105,totalAssertions:105,newP2Assertions:14,passedDatabases:7,databaseCheckpoints:651,logDirectory,
    firstFlowBaseline:baseline(nativeReceiptPath),concurrencyBaseline:baseline(p1ReceiptPath),completeP1Baseline:baseline(completionReceiptPath),schoolBaseline:baseline(schoolPath),inputs:{},evidence:{},runtimes:{},publishedFailures:[]};
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key);
    const build=read(path.join(dir,'pages-build.json')),verification=read(path.join(dir,'pages-verification.json'));
    validatePagesRun(build,verification,{fixture,expectations,readLog:file=>fs.readFileSync(path.join(source,file)),readBarrier:file=>fs.readFileSync(path.join(dir,file))});
    for(const [file,digest] of Object.entries(build.inputs)){assert.equal(hash(path.join(site,file)),digest);receipt.inputs[file]=digest;}
    for(const [file,digest] of Object.entries(build.applicationSources)){
      const relative=`static/examples/order/p2-pages/native/${language}/${file}`;assert.equal(hash(path.join(site,relative)),digest);receipt.inputs[relative]=digest;
    }
    receipt.runtimes[language]={generation:read(path.join(dir,'generation.json')),build,verification,schoolQualification:school.runtimes[language].verification.qualification};
  }
  const capture=(file,relative)=>{
    const destination=path.join(site,logDirectory,relative);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(file,destination);receipt.evidence[path.join(logDirectory,relative)]=hash(destination);
  };
  for(const file of fs.readdirSync(source))if(/^pages-.*\.(log|json)$/.test(file))capture(path.join(source,file),file);
  function captureFolder(folder,relative){for(const item of fs.readdirSync(folder,{withFileTypes:true})){
    const file=path.join(folder,item.name),name=path.join(relative,item.name);
    if(item.isDirectory())captureFolder(file,name);else if(!/sqlite/.test(item.name))capture(file,name);
  }}
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key),verification=receipt.runtimes[language].verification;
    for(const file of fs.readdirSync(dir)) {
      if(/^pages-rounds-/.test(file))captureFolder(path.join(dir,file),key+'/'+file);
      else if(/^pages-.*\.json$/.test(file)||['generation.json','generated-files.json','generator-supplement.json'].includes(file))capture(path.join(dir,file),key+'/'+file);
    }
    const rounds=new Set(verification.checkpoints.map(c=>c.database.split(path.sep)[0]).filter(f=>/^(p1|complete)-rounds-/.test(f)));
    for(const folder of rounds)captureFolder(path.join(dir,folder),key+'/'+folder);
    if(['rust','python'].includes(language)) {
      const failure=fs.readdirSync(dir).filter(f=>/^pages-verification-\d+.json$/.test(f)).map(file=>({file,data:read(path.join(dir,file))})).find(f=>f.data.status==='FAIL'&&f.data.runtimeSource?.kind==='release');
      assert(failure);receipt.publishedFailures.push({runtime:language,phase:'verify',path:path.join(logDirectory,key,failure.file)});
    }
    if(language==='dotnet') {
      const failure=fs.readdirSync(source).filter(f=>/^pages-dotnet-build-\d+.log$/.test(f)).find(f=>fs.readFileSync(path.join(source,f),'utf8').includes("error CS1061: 'UserContext' does not contain a definition for 'ContinuousPagePlan'"));
      assert(failure);receipt.publishedFailures.push({runtime:language,phase:'build',path:path.join(logDirectory,failure)});
    }
  }
  function bind(directory){for(const item of fs.readdirSync(directory,{withFileTypes:true})){
    const file=path.join(directory,item.name);if(item.isDirectory())bind(file);else receipt.inputs[path.relative(site,file)]=hash(file);
  }}
  bind(path.join(base,'p2-pages/discovery'));
  for(const file of ['scripts/order-pages-contract.mjs','scripts/write-order-pages-evidence.mjs','static/examples/order/p2-pages/execution-notes.json'])receipt.inputs[file]=hash(path.join(site,file));
  validatePagesReceipt(receipt,site);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(receipt,null,2)+'\n');console.log(`Wrote ${pagesReceiptPath}: 105/105, SQLite 7/7.`);
}
