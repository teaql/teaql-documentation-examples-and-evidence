"""Verify workspace packages against the actual imported/copied runtime bytes."""
import hashlib
import importlib.metadata
import json
from pathlib import Path
import sys
import zipfile

language, application, *archives = sys.argv[1:]
app = Path(application)
result = {}
if language == 'python':
    import teaql
    root = Path(teaql.__file__).resolve().parent.parent
    result['version'] = importlib.metadata.version('teaql')
    result['entry'] = str(Path(teaql.__file__).resolve())
else:
    root = app
result['files'] = {}
for archive in archives:
    with zipfile.ZipFile(archive) as package:
        names = [n for n in package.namelist() if (n.startswith('teaql/') and not n.endswith('/'))] if language == 'python' else [n for n in package.namelist() if n.startswith('lib/net8.0/') and n.endswith('.dll')]
        assert names, f'No runtime files in {archive}'
        for name in names:
            targets = [root / name] if language == 'python' else list((app / 'bin').glob('Debug/net8.0/' + Path(name).name))
            assert len(targets) == 1, f'Runtime target missing or ambiguous: {name}'
            target = targets[0]
            digest = hashlib.sha256(package.read(name)).hexdigest()
            assert hashlib.sha256(target.read_bytes()).hexdigest() == digest, f'Installed runtime differs: {target}'
            result['files'][str(target)] = digest
print(json.dumps(result, sort_keys=True))
