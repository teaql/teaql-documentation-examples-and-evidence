from pathlib import Path
import hashlib,json,subprocess
root=Path.cwd();art=root/'artifacts/cpp-alignment/infrastructure';repo=root/'.alignment/workspaces/teaql-cpp';commit='d0730d124d4f3a0970e137df7eea25c63730c033';files=['teaql_runtime/include/teaql/runtime/data_store.hpp','teaql_runtime/include/teaql/runtime/locking.hpp','teaql_runtime/include/teaql/runtime/http.hpp','teaql_runtime/include/teaql/runtime/telemetry.hpp','teaql_runtime/include/teaql/runtime/detail/context/declarations.hpp','teaql_core/include/teaql/core/value.hpp','teaql_runtime/src/data_store.cpp','teaql_runtime/src/context/data_store.cpp','teaql_runtime/src/context/locking.cpp','teaql_runtime/src/http.cpp','teaql_runtime/src/telemetry.cpp','teaql_runtime/tests/data_store_tests.cpp','teaql_runtime/tests/locking_tests.cpp']
identities={}
for file in files:
 data=subprocess.check_output(['git','-C',str(repo),'show',commit+':'+file])
 if (repo/file).read_bytes()!=data:raise RuntimeError('Reviewed source differs from public commit: '+file)
 identities[file]=dict(sha256=hashlib.sha256(data).hexdigest(),gitBlob=subprocess.check_output(['git','-C',str(repo),'rev-parse',commit+':'+file],text=True).strip())
(art/'framework-source-review.json').write_text(json.dumps(dict(status='MATCHES_PUBLIC_COMMIT',commit=commit,files=identities,qualification='Source review is not a fresh execution of the complete runtime kernel suite; optional empty-provider and zero-TTL behavior also independently executed in this public-package consumer'),indent=2)+'\n')
messages={}
for line in (art/'public-v4/observe.stdout').read_text().splitlines():
 if line.startswith('PASS '):messages[line[5:]]=messages.get(line[5:],0)+1
other={}
for line in (art/'public-v4/restart.stdout').read_text().splitlines():
 if line.startswith('PASS '):other[line[5:]]=other.get(line[5:],0)+1
if messages!=other or len(messages)!=39 or sum(messages.values())!=45:raise RuntimeError('Incomplete observed checks')
cases=[dict(id=key,task=task) for key,task in [
 ('store-unconfigured','Distinguish an absent generic store from durable cache acceptance'),
 ('store-registration','Install an explicit Global-owned value store through checked UserContext registrations'),
 ('cache-load','Read four active schools through a bounded actual SQLite request'),
 ('cache-scope','Reject forged actor/root before backend lookup even with the exact cache key'),
 ('cache-keys','Keep tenant/actor fixture key namespaces distinct'),
 ('ttl-seconds','Observe nullopt, zero and positive unsigned-second retention'),
 ('ttl-replacement','Replace both cached value and expiry'),
 ('cache-lifetime','Retain integer/text values through explicit owner copies after source close'),
 ('cache-invalidation','Explicitly remove the named cache entry'),
 ('local-lock-owner','Respect owner identity and explicit release'),
 ('local-lock-lease','Use millisecond expiry and reject expired-owner release'),
 ('local-lock-close','Keep a non-expiring lease held after its owner Context closes'),
 ('remote-lock-absent','Observe optional acknowledgements without any mutual exclusion'),
 ('http-absent','Require an explicitly installed HTTP profile/service'),
 ('telemetry-default','Distinguish no-op runtime telemetry from installed exporter delivery'),
 ('ttl-overflow','Preserve typed duration overflow and source-defined poisoned-store behavior'),
 ('compiler-carrier','Reject the retained dangling-view source and compile the owning-carrier correction'),
]]
(art/'catalog.json').write_text(json.dumps(dict(schemaVersion=1,cases=cases,observedMessages=messages,checksPerObservation=sum(messages.values()),observationProcesses=2,qualification='Single-process same-thread synthetic actor/root fixture; manual application cache authorization, no concrete cloud adapter or automatic security/namespace/invalidation claim'),indent=2)+'\n')
print('PUBLIC_FRAMEWORK_AND_INFRASTRUCTURE_CATALOG PASS',len(identities),'framework files,',len(cases),'tasks,',sum(messages.values()),'checks per observation')
