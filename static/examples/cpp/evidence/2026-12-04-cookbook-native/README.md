# Reused native applications for Cookbook tasks

This checkpoint reuses the exact complete, previously evaluated/generated School
and Order applications. It does not claim a new generator run. Both SDKs retain
their 13 original files; School matches the complete annotation baseline and
Order matches the complete secure-document model SDK. Conan uses the locked
public 0.2.0/SQLite package revisions with `--build=never`; CMake selects installed
release lookup independently from Debug build type. Two nonempty CTests passed.

The School query phase passed all thirteen original non-cursor query cases,
including two-parent Top-N, two forward relations, loaded empty children and
selected statistics. The separate advanced application passed loaded-empty,
NotLoaded serialization, binding, stream and resource checks. This is relation
shape evidence, not a SQL-count/N+1 scaling benchmark. Original continuous-page
FAIL 33/34 and source-only outcomes are not rerun or reclassified.

The native transaction program passed on both the advanced fixture and the
documented basic consumer fixture. It observed outer rollback, retained edit,
retry/commit once and AuditAfterCommit preserving the committed change. The
original SQL comparator falsely rejected the advanced fixture: it sorted whole
rows before normalizing the three independently verified expected changes, so
the changed address moved a row. The exact original failure and both databases
remain retained locally. The original comparator and old sealed bytes are
unchanged and still pass on the documented basic baseline.

The separately maintained `check_transactions_current.py` re-sorts full logical
rows after normalization. It retains every field assertion. It passes both
positive advanced comparisons and rejects fourteen distinct real corrupted
database copies under ordinary and optimized Python (28 negative executions).
It also passes both documented-basic comparisons. All unexpected fields, rows
and tables remain subject to equality checks. This is an independent checker
repair, not a runtime fix or a weakened business oracle.

The exact Order application also ran audited graph confirmation/removal, stored
total 2500/root version 2/pen tombstone -2 and a new-process readback. Independent
ordinary/optimized SQL checks passed and the persisted snapshot remained stable.
These runs add no other provider, host, TFP, cloud or old seven-runtime claim.

Full command/stream captures, package/SDK/source/binary identities and executed
harnesses are retained here. Database fixtures and all corruption copies remain
local, outside the disposable build trees. Both registered task-owned builds are
temporarily retained for the next guide-step replay; their processes are reaped.
Website prose/source-lock/site-build acceptance remains pending at this native
checkpoint. No website, generator service or runtime package was deployed.
