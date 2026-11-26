import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nativeRuntimeIds,nativeReceiptPath,validateNativeRun,validateNativeReceipt} from './order-native-contract.mjs';
const site=path.resolve(import.meta.dirname,'..'),base=path.join(site,'static/examples/order');
const read=file=>JSON.parse(fs.readFileSync(file));
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const target=path.join(site,nativeReceiptPath);
if(process.argv.includes('--check')) {
  validateNativeReceipt(read(target),site);console.log('Order native receipt: 56/56, SQLite 7/7; source and log fingerprints verified.');
} else {
  assert(!fs.existsSync(target),'Never overwrite a dated Order execution receipt');
  const source=path.resolve(process.argv[2]||'artifacts/order/2026-10-27');
  const logDirectory='static/examples/order/evidence/native-2026-10-27';
  const fixture=read(path.join(base,'fixture.json')),expectations=read(path.join(base,'expectations.json'));
  const schoolPath='static/examples/school/advanced/verification-transactions-2026-10-27.json';
  const school=read(path.join(site,schoolPath));
  const receipt={schemaVersion:1,stage:'native-sqlite-verified',verifiedAt:new Date().toISOString(),
    passedAssertions:56,totalAssertions:56,passedDatabases:7,provider:'SQLite',logDirectory,
    schoolBaseline:{path:schoolPath,sha256:hash(path.join(site,schoolPath))},
    schoolQualifications:Object.fromEntries(nativeRuntimeIds.map(l=>[l,school.runtimes[l].verification.qualification])),
    inputs:{},evidence:{},runtimes:{}};
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key);
    const build=read(path.join(dir,'build.json')),verification=read(path.join(dir,'verification.json'));
    validateNativeRun(build,verification,{fixture,expectations,readLog:file=>fs.readFileSync(path.join(source,file))});
    for(const [file,expectedHash] of Object.entries(build.inputs)) {
      assert.equal(hash(path.join(site,file)),expectedHash,`Changed after run: ${file}`);receipt.inputs[file]=expectedHash;
    }
    for(const [file,expectedHash] of Object.entries(build.applicationSources)) {
      const relative=`static/examples/order/native/${language}/${file}`;
      assert.equal(hash(path.join(site,relative)),expectedHash,'Application changed after build');receipt.inputs[relative]=expectedHash;
    }
    receipt.runtimes[language]={generation:read(path.join(dir,'generation.json')),build,verification,
      schoolQualification:receipt.schoolQualifications[language]};
  }
  // Validate everything before publishing the new local receipt. Older attempts remain separate evidence.
  const capture=(file,relative)=>{
    const destination=path.join(site,logDirectory,relative);fs.mkdirSync(path.dirname(destination),{recursive:true});
    fs.copyFileSync(file,destination);receipt.evidence[path.join(logDirectory,relative)]=hash(destination);
  };
  for(const item of fs.readdirSync(source,{withFileTypes:true})) {
    if(item.isFile() && /\.(log|json)$/.test(item.name))capture(path.join(source,item.name),item.name);
  }
  for(const language of nativeRuntimeIds) {
    const key=language==='go'?'golang':language,dir=path.join(source,key);
    for(const file of fs.readdirSync(dir))if(/^(verification-|failure-|build-).*\.json$/.test(file)||['generation.json','generated-files.json','generator-supplement.json'].includes(file))capture(path.join(dir,file),key+'/'+file);
    for(const folder of ['assist','workspace-assist']) {
      const directory=path.join(dir,folder);if(!fs.existsSync(directory))continue;
      for(const file of fs.readdirSync(directory))capture(path.join(directory,file),key+'/'+folder+'/'+file);
    }
  }
  function bind(directory) {
    for(const item of fs.readdirSync(directory,{withFileTypes:true})) {
      const file=path.join(directory,item.name);if(item.isDirectory())bind(file);else receipt.inputs[path.relative(site,file)]=hash(file);
    }
  }
  bind(path.join(base,'generator-supplement'));bind(path.join(base,'generator-evidence'));
  for(const file of ['scripts/order-native-contract.mjs','scripts/write-order-evidence.mjs','static/examples/order/AGENTS.md','static/examples/order/scenario-catalog.json','static/examples/order/execution-notes.json'])receipt.inputs[file]=hash(path.join(site,file));
  validateNativeReceipt(receipt,site);
  fs.writeFileSync(target,JSON.stringify(receipt,null,2)+'\n');console.log(`Wrote ${nativeReceiptPath}: 56/56, SQLite 7/7.`);
}
