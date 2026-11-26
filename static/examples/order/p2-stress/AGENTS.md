# Sustained Order concurrency acceptance

Local evidence only. Reuse the exact evaluated Order 1.2.0 model and retained
Assist/generation from p2-faults. Never alter historical inputs or generated library
sources. Composition APIs may be discovered in runtime SDK and generator templates.

Four long-lived native processes share a SQLite database, each owning one provider
and reusing it across requests. This tests independent request workers, not shared
UserContext thread safety. Queries are bounded and audited mutations atomically
update a complete Order and its single item. No hidden retry or busy reclassification.
Cancellation is cooperative after a real Order UPDATE; provider failure is a test
trigger on the item UPDATE. Preserve native errors and every operation result.

The oracle is read-only. Test setup and independent write-lock probes are separate.
Calibrate resource detection with a held native transaction. Check quiescent native
resources, task completion, warm-to-load plateau, cooldown, recovery and explicit
provider shutdown. Do not infer absence of all leaks from a bounded soak, FD counts,
application counters or throughput. Keep School, historical Order and pending-release
qualifications intact. A smoke profile never receives a formal PASS receipt.
