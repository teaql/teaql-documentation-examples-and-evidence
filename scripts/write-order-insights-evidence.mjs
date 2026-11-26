import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nativeRuntimeIds,nativeReceiptPath} from './order-native-contract.mjs';
import {p1ReceiptPath} from './order-p1-contract.mjs';
import {completionReceiptPath} from './order-completion-contract.mjs';
import {pagesReceiptPath} from './order-pages-contract.mjs';
import {insightsReceiptPath,validateInsightsRun,validateInsightsReceipt} from './order-insights-contract.mjs';
const site=path.resolve(import.meta.dirname,'..'),base=path.join(site,'static/examples/order');
const read=file=>JSON.parse(fs.readFileSync(file)),hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const target=path.join(site,insightsReceiptPath);
if(process.argv.includes('--check')) {
  validateInsightsReceipt(read(target),site);console.log('Order P2 insights: 119/119, SQLite 7/7, 742 independent database checkpoints; historical receipts retained.');
} else {
  assert(!fs.existsSync(target),'Never overwrite a dated Order receipt');
  const source=path.resolve(process.argv[2]||'artifacts/order/2026-10-27');
  const fixture=read(path.join(base,'fixture.json')),expectations=read(path.join(base,'expectations.json'));
  const schoolPath='static/examples/school/advanced/verification-transactions-2026-10-27.json',school=read(path.join(site,schoolPath));
  const logDirectory='static/examples/order/p2-insights/evidence/native-2026-10-27',baseline=file=>({path:file,sha256:hash(path.join(site,file))});
  const receipt={schemaVersion:1,stage:'order-p2-insights-native-sqlite-verified',verifiedAt:new Date().toISOString(),provider:'SQLite',passedAssertions:119,totalAssertions:119,newP2Assertions:14,passedDatabases:7,databaseCheckpoints:742,logDirectory,
    firstFlowBaseline:baseline(nativeReceiptPath),concurrencyBaseline:baseline(p1ReceiptPath),completeP1Baseline:baseline(completionReceiptPath),paginationBaseline:baseline(pagesReceiptPath),discoveryMode:'local-evidence-only-user-selected',freshOnlineEvaluation:false,schoolBaseline:baseline(schoolPath),inputs:{},evidence:{},runtimes:{},};
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key);
    const build=read(path.join(dir,'insights-build.json')),verification=read(path.join(dir,'insights-verification.json'));
    validateInsightsRun(build,verification,{fixture,expectations,readLog:file=>fs.readFileSync(path.join(source,file)),readBarrier:file=>fs.readFileSync(path.join(dir,file))});
    for(const [file,digest] of Object.entries(build.inputs)){assert.equal(hash(path.join(site,file)),digest);receipt.inputs[file]=digest;}
    for(const [file,digest] of Object.entries(build.applicationSources)){
      const relative=`static/examples/order/p2-insights/native/${language}/${file}`;assert.equal(hash(path.join(site,relative)),digest);receipt.inputs[relative]=digest;
    }
    receipt.runtimes[language]={generation:read(path.join(dir,'generation.json')),build,verification,schoolQualification:school.runtimes[language].verification.qualification};
  }
  const capture=(file,relative)=>{
    const destination=path.join(site,logDirectory,relative);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(file,destination);receipt.evidence[path.join(logDirectory,relative)]=hash(destination);
  };
  for(const file of fs.readdirSync(source))if(/^insights-.*\.(log|json)$/.test(file))capture(path.join(source,file),file);
  function captureFolder(folder,relative){for(const item of fs.readdirSync(folder,{withFileTypes:true})){
    const file=path.join(folder,item.name),name=path.join(relative,item.name);
    if(item.isDirectory())captureFolder(file,name);else if(!/sqlite/.test(item.name))capture(file,name);
  }}
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key),verification=receipt.runtimes[language].verification;
    for(const file of fs.readdirSync(dir)) {
      if(/^insights-rounds-/.test(file))captureFolder(path.join(dir,file),key+'/'+file);
      else if(/^insights-.*\.json$/.test(file)||['generation.json','generated-files.json','generator-supplement.json'].includes(file))capture(path.join(dir,file),key+'/'+file);
    }
    const rounds=new Set(verification.checkpoints.map(c=>c.database.split(path.sep)[0]).filter(f=>/^(p1|complete|pages)-rounds-/.test(f)));
    for(const folder of rounds)captureFolder(path.join(dir,folder),key+'/'+folder);

  }
  function bind(directory){for(const item of fs.readdirSync(directory,{withFileTypes:true})){
    const file=path.join(directory,item.name);if(item.isDirectory())bind(file);else receipt.inputs[path.relative(site,file)]=hash(file);
  }}
  bind(path.join(base,'p2-insights/discovery'));
  for(const file of ['scripts/order-insights-contract.mjs','scripts/write-order-insights-evidence.mjs','static/examples/order/p2-insights/execution-notes.json'])receipt.inputs[file]=hash(path.join(site,file));
  validateInsightsReceipt(receipt,site);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(receipt,null,2)+'\n');console.log(`Wrote ${insightsReceiptPath}: 119/119, SQLite 7/7.`);
}
