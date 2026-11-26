import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nativeReceiptPath,nativeRuntimeIds} from './order-native-contract.mjs';
import {p1ReceiptPath,validateP1Run,validateP1Receipt} from './order-p1-contract.mjs';
const site=path.resolve(import.meta.dirname,'..'),base=path.join(site,'static/examples/order');
const read=file=>JSON.parse(fs.readFileSync(file));
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const target=path.join(site,p1ReceiptPath);
if(process.argv.includes('--check')) {
  validateP1Receipt(read(target),site);console.log('Order P1: 77/77, SQLite 7/7, 49 rounds / 98 workers; first-flow and School receipts retained.');
} else {
  assert(!fs.existsSync(target),'Never overwrite a dated Order P1 receipt');
  const source=path.resolve(process.argv[2]||'artifacts/order/2026-10-27');
  const fixture=read(path.join(base,'fixture.json')),expectations=read(path.join(base,'expectations.json'));
  const schoolPath='static/examples/school/advanced/verification-transactions-2026-10-27.json',school=read(path.join(site,schoolPath));
  const logDirectory='static/examples/order/p1/evidence/native-2026-10-27';
  const receipt={schemaVersion:1,stage:'order-p1-native-sqlite-verified',verifiedAt:new Date().toISOString(),
    passedAssertions:77,totalAssertions:77,newP1Assertions:21,passedDatabases:7,workerRounds:49,provider:'SQLite',logDirectory,
    firstFlowBaseline:{path:nativeReceiptPath,sha256:hash(path.join(site,nativeReceiptPath))},
    schoolBaseline:{path:schoolPath,sha256:hash(path.join(site,schoolPath))},inputs:{},evidence:{},runtimes:{}};
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key);
    const build=read(path.join(dir,'p1-build.json')),verification=read(path.join(dir,'p1-verification.json'));
    validateP1Run(build,verification,{fixture,expectations,readLog:file=>fs.readFileSync(path.join(source,file)),readBarrier:file=>fs.readFileSync(path.join(dir,file))});
    for(const [file,digest] of Object.entries(build.inputs)) {assert.equal(hash(path.join(site,file)),digest);receipt.inputs[file]=digest;}
    for(const [file,digest] of Object.entries(build.applicationSources)) {
      const relative=`static/examples/order/p1/native/${language}/${file}`;assert.equal(hash(path.join(site,relative)),digest);receipt.inputs[relative]=digest;
    }
    receipt.runtimes[language]={generation:read(path.join(dir,'generation.json')),build,verification,schoolQualification:school.runtimes[language].verification.qualification};
  }
  const capture=(file,relative)=>{
    const destination=path.join(site,logDirectory,relative);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(file,destination);receipt.evidence[path.join(logDirectory,relative)]=hash(destination);
  };
  for(const file of fs.readdirSync(source))if(/^p1-.*\.(log|json)$/.test(file))capture(path.join(source,file),file);
  function captureRounds(folder,relative) {
    for(const item of fs.readdirSync(folder,{withFileTypes:true})) {
      const file=path.join(folder,item.name),name=path.join(relative,item.name);
      if(item.isDirectory())captureRounds(file,name);else if(!/sqlite/.test(item.name))capture(file,name);
    }
  }
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key);
    for(const file of fs.readdirSync(dir)) {
      if(/^p1-rounds-/.test(file))captureRounds(path.join(dir,file),key+'/'+file);
      else if(/^p1-.*\.json$/.test(file)||['generation.json','generated-files.json','generator-supplement.json'].includes(file))capture(path.join(dir,file),key+'/'+file);
    }
  }
  function bind(directory) {
    for(const item of fs.readdirSync(directory,{withFileTypes:true})) {
      const file=path.join(directory,item.name);if(item.isDirectory())bind(file);else receipt.inputs[path.relative(site,file)]=hash(file);
    }
  }
  bind(path.join(base,'p1/discovery'));
  for(const file of ['scripts/order-p1-contract.mjs','scripts/write-order-p1-evidence.mjs','static/examples/order/p1/execution-notes.json'])receipt.inputs[file]=hash(path.join(site,file));
  validateP1Receipt(receipt,site);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(receipt,null,2)+'\n');
  console.log(`Wrote ${p1ReceiptPath}: 77/77, SQLite 7/7.`);
}
