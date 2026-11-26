# Order P1 acceptance

Follow ../AGENTS.md. Preserve the first-flow sources, runner and dated receipt.
The maintained P1 console sources include the eight original cases plus native
workers and fresh-process reads. Do not edit generated domain libraries.

Workers load a complete order with its original version before reporting ready.
Use two distinct processes, bounded queries, explicit audit reasons and a shared
barrier. Do not reload or retry after the barrier. Only order_note is writable.
For stale-order, release B, verify its commit in SQLite, then release A. For both
concurrent cases, release the two workers with the same barrier file. Record PIDs,
observed version and note, timestamps, outcomes and native conflict diagnostics.
Busy, locked and timeout failures are failures, never optimistic conflicts.

Each round starts from a clone of the independently verified seeded SQLite store.
Never seed SQL. Independent read-only checks must preserve every other field, row,
item, amount, ID and timestamp. Fresh native graph reads must agree with SQLite.
Run three independent rounds per concurrent case without inflating case counts.
Keep School and first-flow qualifications unchanged; new results require their
own receipt, native source hashes and actual runtime resolution.
