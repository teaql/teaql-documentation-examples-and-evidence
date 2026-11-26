import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {stockReceiptPath,validateStockRun,validateStockReceipt} from './order-stock-contract.mjs';
import {isolationReceiptPath} from './order-isolation-contract.mjs';import {nativeRuntimeIds} from './order-native-contract.mjs';
const site=path.resolve(import.meta.dirname,'..'),base='static/examples/order/p2-stock',read=f=>JSON.parse(fs.readFileSync(f)),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const target=path.join(site,stockReceiptPath);
if(process.argv.includes('--check')){validateStockReceipt(read(target),site);console.log('Order stock: 7/7, SQLite 7/7, 47 native requests/runtime, 392 database checkpoints; isolation 7/7, core 119/119 and School retained.');}
else{
 assert(!fs.existsSync(target),'Never overwrite a dated receipt');const source=path.resolve(process.argv[2]||'artifacts/order-stock/2026-10-27'),core=read(path.join(site,isolationReceiptPath));
 const r={schemaVersion:1,stage:'order-p2-stock-native-sqlite-verified',verifiedAt:new Date().toISOString(),passedAssertions:7,totalAssertions:7,passedDatabases:7,databaseCheckpoints:392,requestsPerRuntime:47,concurrentRounds:42,provider:'SQLite',discoveryMode:'local-evaluation-generation-and-assist',freshOnlineEvaluation:false,previousBaseline:{path:isolationReceiptPath,sha256:hash(path.join(site,isolationReceiptPath))},coreBaseline:core.coreBaseline,schoolBaseline:core.schoolBaseline,logDirectory:base+'/evidence/native-2026-10-28',inputs:{},evidence:{},runtimes:{}};
 for(const language of nativeRuntimeIds){const key=language==='go'?'golang':language,dir=path.join(source,key),build=read(path.join(dir,'stock-build.json')),verification=read(path.join(dir,'stock-verification.json'));
  validateStockRun(build,verification,{readLog:f=>fs.readFileSync(path.join(source,f)),readFile:f=>fs.readFileSync(path.join(dir,f))});
  for(const [file,digest] of Object.entries(build.inputs)){assert.equal(hash(path.join(site,file)),digest);r.inputs[file]=digest;}
  for(const [file,digest] of Object.entries(build.applicationSources)){const name=base+`/native/${language}/${file}`;assert.equal(hash(path.join(site,name)),digest);r.inputs[name]=digest;}
  r.runtimes[language]={generation:read(path.join(dir,'generation.json')),build,verification};
 }
 const capture=(from,relative)=>{const to=path.join(site,r.logDirectory,relative);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);r.evidence[path.join(r.logDirectory,relative)]=hash(to);};
 for(const name of fs.readdirSync(source))if(/^stock-.*\.(log|json)$/.test(name))capture(path.join(source,name),name);
 const folder=(from,prefix)=>{for(const item of fs.readdirSync(from,{withFileTypes:true})){const file=path.join(from,item.name),name=path.join(prefix,item.name);if(item.isDirectory())folder(file,name);else if(!/sqlite/.test(item.name))capture(file,name);}};
 for(const language of nativeRuntimeIds){const key=language==='go'?'golang':language,dir=path.join(source,key);for(const name of fs.readdirSync(dir))if(name.startsWith('stock-rounds-'))folder(path.join(dir,name),key+'/'+name);else if(/^stock-.*\.json$/.test(name)||['generation.json','generated-files.json'].includes(name))capture(path.join(dir,name),key+'/'+name);}
 const bind=dir=>{for(const item of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isDirectory())bind(file);else r.inputs[path.relative(site,file)]=hash(file);}};
 bind(path.join(site,base,'discovery'));for(const file of ['scripts/order-stock-contract.mjs','scripts/write-order-stock-evidence.mjs',base+'/execution-notes.json'])r.inputs[file]=hash(path.join(site,file));
 validateStockReceipt(r,site);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n');console.log(`Wrote ${stockReceiptPath}: 7/7 stock; isolation 7/7, core 119/119 retained.`);
}
