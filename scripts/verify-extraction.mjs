import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'examples-manifest.json'),'utf8'));
const seen=new Set();let bytes=0;
for(const record of manifest.files){
 if(!record.path.startsWith('static/examples/')||record.path.split('/').some(part=>['.','..'].includes(part))||seen.has(record.path))throw new Error('Invalid manifest path');
 seen.add(record.path);const file=path.join(root,record.path);const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size!==record.bytes||createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==record.sha256)throw new Error(`Extraction bytes differ: ${record.path}`);
 bytes+=stat.size;
}
if(seen.size!==manifest.fileCount||bytes!==manifest.totalBytes)throw new Error('Extraction totals differ');
console.log(`PASS: ${seen.size} exact example files, ${bytes} bytes from ${manifest.sourceRepository}@${manifest.sourceRevision}`);
