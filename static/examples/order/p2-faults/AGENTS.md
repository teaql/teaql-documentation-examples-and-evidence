# Order transaction lifecycle fault acceptance

Local evidence only. Reuse the exact source-bound Order 1.2.0 model, local evaluation,
49 Assist scopes/language and 14 generated targets. Never edit old inputs/receipts
or generated domain files. Discover composition APIs from local runtime sources.

One native process/provider/context handles the failed operation and a fresh retry.
Keep generated audited mutations and scoped, bounded Q/E reads. Cancellation is a
native cooperative signal at an awaited checkpoint after Order/inventory writes;
it is not proof of interrupting an arbitrary SQL statement mid-execution.

Statement failure uses a separate test-only SQLite receipt trigger. Commit failure
uses a real independent reader holding a SHARED lock under DELETE journal mode
while native COMMIT runs. Never replace COMMIT with an application-thrown error.
Only the read-only oracle checks business data; fault setup/lock probes are separate.

The parent verifies unchanged full snapshots while the transaction waits and after
failure, tests write-lock ownership during the transaction and release afterward,
removes the controlled fault and releases recovery. Same-provider/context recovery
must commit the same request once; the success control must replay without writes.
Join/cancel all test tasks and watchers. Record real lifecycle events, native error
types and provider identities. Do not claim pool counts or physical connection
closure without evidence. Database identity counters are outside domain snapshots.

Preserve all historical qualifications, errors and exact cached runtime identities.
Native SQLite and bounded repeated fault cases do not certify sustained stress,
HTTP request abort wiring, other databases or ambiguous post-commit outcomes.
