"""Execute source-only guard bypasses and actual Context/cache/root controls.

Usage: python verify_extra.py NATIVE_BINARY SEEDED_DATABASE FIXTURE NEW_OUTPUT
These are regression probes, including internal runtime SPI, not a public DTO.
"""
import hashlib
import json
import os
import shutil
import sqlite3
import subprocess
import sys
from pathlib import Path
from check_database import load, seed

public_only = sys.argv[-1] == "--public-read-controls"
inputs = sys.argv[1:-1] if public_only else sys.argv[1:]
binary, database, fixture, output = map(lambda p: Path(p).resolve(), inputs)
output.mkdir()
request = output / 'request.json'
request.write_text('{"op":"list","limit":2}\n')
records = []
before_hash = hashlib.sha256(database.read_bytes()).hexdigest()
baseline = load(database)
seed(baseline, json.loads(fixture.read_text()))


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def lines(text, prefix):
    return [json.loads(row[len(prefix):]) for row in text.splitlines() if row.startswith(prefix)]


def run(name, phase, db, token=None):
    args = [str(binary), phase, str(db), str(request)] + ([] if token is None else [token])
    result = subprocess.run(args, env={**os.environ, 'TEAQL_LOG_ENDPOINT': 'stdout',
                                      'TEAQL_LOG_FORMAT': 'json'}, capture_output=True, timeout=120)
    text = (result.stdout + result.stderr).decode()
    (output / (name + '.log')).write_text(text)
    records.append(dict(name=name, args=args, exitCode=result.returncode,
                        logSha256=hashlib.sha256(text.encode()).hexdigest()))
    (output / 'commands.json').write_text(json.dumps(records, indent=2) + '\n')
    require(result.returncode == 0, name + ': ' + text)
    return text


actor = run('actor-only-cache', 'cache-actor', database)
pages = lines(actor, 'ORDER_ISOLATION_RESULT ')[0]['pages']
require([p['plan'] for p in pages] == ['ID_SET_BUILD', 'ID_SET_BUILD', 'ID_SET_HIT'], 'actor key plans')
require([p['actor'] for p in pages] == ['ACTOR-A', 'ACTOR-READ', 'ACTOR-A'], 'native actor bindings')
require(pages[0]['rows'] == pages[1]['rows'] == pages[2]['rows'], 'same root/buyer population')
events = lines(actor, 'ORDER_ID_STORE_EVENTS ')[0]
puts = [e for e in events if e['op'] == 'put']
gets = [e for e in events if e['op'] == 'get']
require(len(puts) == 2 and len({e['key'] for e in gets}) == 2, 'actor separates real store keys')
require(puts[0]['ids'] == puts[1]['ids'] and any(e['hit'] for e in gets), 'real store population/hit')
rebound = run('actor-rebinding', 'binding-negative', database)
require(lines(rebound, 'ORDER_ISOLATION_RESULT ') == [{'code': 'NATIVE_CONTEXT_REJECTED'}],
        'actual native actor mismatch rejected')
require('"category":"SQL"' not in rebound.split('ORDER_TRUSTED_CONTEXT ', 1)[-1],
        'binding rejection precedes business SQL')
for name in ['missing', 'ambiguous']:
    db_path = output / (name + '.sqlite')
    shutil.copy2(database, db_path)
    with sqlite3.connect(db_path) as connection:
        connection.execute("UPDATE commerce_platform_data SET tenant_key=? WHERE id=?",
                           ('TENANT-MISSING' if name == 'missing' else 'TENANT-A',
                            1 if name == 'missing' else 2))
    text = run(name, 'request', db_path, 'a')
    require(lines(text, 'ORDER_ISOLATION_RESULT ') == [{'code': 'INVALID_TRUSTED_SCOPE'}],
            'invalid trusted root rejected')
    require(not lines(text, 'ORDER_TRUSTED_CONTEXT '), 'no incorrectly bound root')
    sql = [json.loads(row)['sql'] for row in text.splitlines()
           if row.startswith('{') and json.loads(row).get('category') == 'SQL']
    require(sql and all('commerce_platform_data' in query and 'customer_order_data' not in query
                        and 'order_item_data' not in query for query in sql), 'root-only lookup')

controls = ['readonly', 'forbidden-field', 'identity-header', 'version-header', 'unversioned',
            'missing-business', 'other-buyer', 'other-tenant', 'foreign-item']
for name in ([] if public_only else controls):
    db_path = output / (name + '.sqlite')
    shutil.copy2(database, db_path)
    text = run(name, 'guard-negative', db_path, name)
    atomic = name in ['other-buyer', 'other-tenant', 'foreign-item']
    require(lines(text, 'ORDER_ISOLATION_RESULT ') ==
            [dict(code='ATOMIC_SCOPE_REJECTED' if atomic else 'POLICY_REJECTED', control=name)],
            'exact native guard result')
    require(not lines(text, 'ORDER_TRUSTED_AUDIT '), 'no success audit for rejected write')
    sql = [json.loads(row) for row in text.splitlines()
           if row.startswith('{') and json.loads(row).get('category') == 'SQL']
    writes = [row for row in sql if 'UPDATE ' in row['sql']]
    if atomic:
        require(len(writes) == 1 and writes[0]['affected_rows'] == 0, 'atomic guarded UPDATE affects zero')
        where = writes[0]['sql'].split('WHERE', 1)[-1]
        require('commerce_platform = 1' in where and "buyer_reference = 'BUYER-A'" in where,
                'trusted scope reaches atomic statement')
        require(len(lines(text, 'ORDER_TRUSTED_WRITE_GUARD ')) == 1, 'real callback guard dispatch')
    else:
        require(not writes, 'typed policy denial before mutation SQL')
    require(load(db_path) == baseline, 'no persisted field/metadata change after ' + name)
require(load(database) == baseline and hashlib.sha256(database.read_bytes()).hexdigest() == before_hash,
        'original database changed')
(output / 'receipt.json').write_text(json.dumps(dict(status='PASS', controls=4 if public_only else 13,
    guardBypasses=0 if public_only else 9, nativeActorCacheRootControls=4, databaseSha256=before_hash,
    binarySha256=hashlib.sha256(binary.read_bytes()).hexdigest(), records=records), indent=2) + '\n')
print('ORDER_ISOLATION_EXTRA_OK', 4 if public_only else 13)
