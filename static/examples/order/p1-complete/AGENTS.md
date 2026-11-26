# Remaining Order P1 acceptance

Follow ../AGENTS.md. Keep first-flow, concurrency P1 and School evidence immutable.
Use the same evaluated model and fixture; record separate sources and receipts.

Explicit removal is audited soft deletion. A filtered item projection is not a
replacement collection: save a note through that projection and prove every item
remains. Reload all bounded items before removing SKU-PEN. Recompute the total
from validated remaining lines, then persist the order total and deletion in one
provider transaction. A stale deletion control must execute the order UPDATE
before the item failure and roll the order back, retaining the independent winner.
Check fresh normal and deleted-only queries and every SQLite field independently.

State transitions are application rules: DRAFT -> CONFIRMED or CANCELLED, and
CONFIRMED -> CANCELLED. Reject every other pair, including repeated states, an
unknown target and all edits outside DRAFT. Use generated constant setters and
the fully loaded original version. Never infer that KSML enforces this matrix.
Keep state changes free of payment, refund and stock side effects.

New implementations must rerun all eleven earlier Order cases. Preserve runtime
and generator pending-release qualifications; record published failures before
any explicitly selected workspace run. Never count generic exceptions, failed
commands, busy/locked/timeout errors or unchecked snapshots as acceptance.
