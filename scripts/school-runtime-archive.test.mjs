import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const checker = new URL('./school-runtime-archive.py', import.meta.url).pathname;
for (const language of ['python', 'dotnet']) test(`${language} package proof rejects changed installed runtime bytes`, () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'school-runtime-archive-test-'));
  try {
    const setup = spawnSync('python3', ['-c', `
from pathlib import Path
import zipfile,sys
root=Path(sys.argv[1]); lang=sys.argv[2]
if lang=='python':
    target=root/'teaql/__init__.py'; name='teaql/__init__.py'
    metadata=root/'teaql-0.3.1.dist-info'; metadata.mkdir()
    (metadata/'METADATA').write_text('Name: teaql\\nVersion: 0.3.1\\n')
else:
    target=root/'bin/Debug/net8.0/TeaQL.Runtime.dll'; name='lib/net8.0/TeaQL.Runtime.dll'
target.parent.mkdir(parents=True); target.write_bytes(b'')
with zipfile.ZipFile(root/'runtime.zip','w') as z: z.writestr(name,b'')
print(target)
`, root, language], {encoding: 'utf8'});
    assert.equal(setup.status, 0, setup.stderr);
    const run = () => spawnSync('python3', [checker, language, root, path.join(root, 'runtime.zip')],
      {encoding: 'utf8', env: {...process.env, PYTHONPATH: root}});
    const valid = run(); assert.equal(valid.status, 0, valid.stderr);
    assert.equal(Object.keys(JSON.parse(valid.stdout).files).length, 1);
    fs.writeFileSync(setup.stdout.trim(), language === 'python' ? '# unrecorded replacement\n' : 'unrecorded replacement');
    const changed = run(); assert.notEqual(changed.status, 0); assert.match(changed.stderr, /Installed runtime differs/);
  } finally { fs.rmSync(root, {recursive: true, force: true}); }
});
