import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {faultsReceiptPath,validateFaultsRun,validateFaultsReceipt} from './order-faults-contract.mjs';
import {stockReceiptPath} from './order-stock-contract.mjs';import {nativeRuntimeIds} from './order-native-contract.mjs';
const site=path.resolve(import.meta.dirname,'..'),base='static/examples/order/p2-faults',read=f=>JSON.parse(fs.readFileSync(f)),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const target=path.join(site,faultsReceiptPath);
if(process.argv.includes('--check')){validateFaultsReceipt(read(target),site);console.log('Order faults: 7/7, SQLite 7/7, 11 lifecycle runs/runtime, 315 database checkpoints, 147 lock probes; stock 7/7, isolation 7/7, core 119/119 and School retained.');}
else{
 assert(!fs.existsSync(target),'Never overwrite a dated receipt');const source=path.resolve(process.argv[2]||'artifacts/order-faults/2026-10-28'),core=read(path.join(site,stockReceiptPath));
 const r={schemaVersion:1,stage:'order-p2-faults-native-sqlite-verified',verifiedAt:new Date().toISOString(),passedAssertions:7,totalAssertions:7,passedDatabases:7,databaseCheckpoints:315,runsPerRuntime:11,lockProbes:147,provider:'SQLite',discoveryMode:'retained-exact-model-local-generation-and-local-runtime-spi',freshOnlineEvaluation:false,freshGeneration:false,previousBaseline:{path:stockReceiptPath,sha256:hash(path.join(site,stockReceiptPath))},coreBaseline:core.coreBaseline,schoolBaseline:core.schoolBaseline,logDirectory:base+'/evidence/native-2026-10-28',inputs:{},evidence:{},runtimes:{},publishedFailures:[{runtime:'java',scope:'lifecycle COMMIT failure and pooled connection cleanup',evidence:base+'/discovery/java-published-failure/manifest.json',qualification:'published-runtime-failed; workspace-fix-pending-release'}]};
 for(const language of nativeRuntimeIds){const key=language==='go'?'golang':language,dir=path.join(source,key),build=read(path.join(dir,'faults-build.json')),verification=read(path.join(dir,'faults-verification.json'));
  validateFaultsRun(build,verification,{readLog:f=>fs.readFileSync(path.join(source,f)),readFile:f=>fs.readFileSync(path.join(dir,f))});
  for(const [file,digest] of Object.entries(build.inputs)){assert.equal(hash(path.join(site,file)),digest);r.inputs[file]=digest;}
  for(const [file,digest] of Object.entries(build.applicationSources)){const name=base+`/native/${language}/${file}`;assert.equal(hash(path.join(site,name)),digest);r.inputs[name]=digest;}
  r.runtimes[language]={generation:read(path.join(dir,'generation.json')),build,verification};
 }
 const capture=(from,relative)=>{const to=path.join(site,r.logDirectory,relative);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);r.evidence[path.join(r.logDirectory,relative)]=hash(to);};
 for(const name of fs.readdirSync(source))if(/^faults-.*\.(log|json)$/.test(name))capture(path.join(source,name),name);
 const folder=(from,prefix)=>{for(const item of fs.readdirSync(from,{withFileTypes:true})){const file=path.join(from,item.name),name=path.join(prefix,item.name);if(item.isDirectory())folder(file,name);else if(!/sqlite/.test(item.name))capture(file,name);}};
 for(const language of nativeRuntimeIds){const key=language==='go'?'golang':language,dir=path.join(source,key);for(const name of fs.readdirSync(dir))if(name.startsWith('faults-rounds-'))folder(path.join(dir,name),key+'/'+name);else if(/^faults-.*\.json$/.test(name)||['generation.json','generated-files.json'].includes(name))capture(path.join(dir,name),key+'/'+name);}
 const bind=dir=>{for(const item of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isDirectory())bind(file);else r.inputs[path.relative(site,file)]=hash(file);}};
 bind(path.join(site,base,'discovery'));for(const file of ['scripts/order-faults-contract.mjs','scripts/write-order-faults-evidence.mjs',base+'/execution-notes.json'])r.inputs[file]=hash(path.join(site,file));
 validateFaultsReceipt(r,site);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n');console.log(`Wrote ${faultsReceiptPath}: 7/7 faults; stock 7/7, isolation 7/7, core 119/119 retained.`);
}
