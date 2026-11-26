# Order stock reservation

Local evidence only. Preserve every bound School and Order source and receipt.
Evaluate and generate the model revision locally. Do not read generated domain
library source for API discovery or hand-edit generated files. Use generated
application guides, progressive Assist, runtime sources and exact diagnostics.

The facade binds tenant and buyer from server-owned sessions. Load complete
scalars for the tenant aggregate, one scoped order and one SKU inventory. Validate
one complete bounded order-item list separately. Never save a truncated projection.

A successful reserve changes tenant reservation_sequence, DRAFT order status,
inventory available/reserved quantities and inserts one immutable reservation
receipt in one real provider transaction. All writers use the tenant version CAS.
This deliberately serializes reservations per tenant; do not claim fine-grained
SKU locking, sustained throughput or safety against arbitrary raw Q writers.

Scope request keys by tenant and buyer. Exact replays return the stored receipt
without writes; different payloads for an existing key reject. On a genuine
optimistic conflict, retry at most three times with fresh full reads, then check
receipt/stock again. Busy/locked/timeouts never qualify as optimistic conflicts.

The rollback control installs a test-only SQLite trigger which aborts receipt
insertion. Require actual earlier order/inventory UPDATEs and the failed receipt
INSERT, followed by unchanged full snapshots. The read-only oracle never seeds,
mutates rows or installs faults. Successful retries after removing the trigger
must not inherit a consumed request key.

Concurrency uses independent processes, atomically published ready files and a
parent-owned release barrier. Check the database while both wait and after each
winner/replay/insufficient-stock outcome. Retain all failures, sources, exact
resolved artifacts and the existing pending-release/deployment qualifications.
