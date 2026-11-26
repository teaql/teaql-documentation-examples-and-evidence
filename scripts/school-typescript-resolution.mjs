import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {typeScriptPackageFingerprint} from './school-runtime-source.mjs';

// Run with the same Node executable as the application and resolve from its root.
const require = createRequire(path.resolve(process.argv[2], 'package.json'));
const entries = Object.fromEntries(['teaql-ts', 'teaql-ts/sql/core', 'teaql-ts/sql/sqlite']
  .map(name => [name, require.resolve(name)]));
const root = fs.realpathSync(path.resolve(path.dirname(entries['teaql-ts']), '..'));
const {name, version} = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
console.log(JSON.stringify({name, version, root, entries, packageSha256: typeScriptPackageFingerprint(root)}));
