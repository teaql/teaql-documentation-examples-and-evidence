# Order bounded queries and continuous export

Follow ../AGENTS.md. Preserve School and all historical Order receipts and sources.
Use the unchanged Order model with a separate nine-order, 27-item fixture; eight
orders match BUYER-EXPORT and one is a filter control. This is not tenant isolation.

Bound list pages to at most three orders and one item preview per order. Sort by
total then ID; compare exact filtered counts, ties, empty tails and repeated reads.
Reject negative offsets and limits outside 1..3 before executing the query.
Never recompute the order total from a truncated preview or mutate these projections.

Continuous export uses a trusted namespace/TTL and one context per sequence. Prove
ascending and descending ID seeks, cache-miss recovery, fresh-process restart,
predicate isolation and composite-sort fallback. Explicitly request an exact count;
compare all totals and rows against independent read-only SQLite. Retain actual
native plan observations and SQL, not an application-invented plan label.

Every read sequence must leave every stored field, identity, relation and timestamp
unchanged. Rerun the thirteen P0/P1 cases on their original separate fixture. Keep
all failed published attempts before explicitly selecting a recorded workspace fix.
