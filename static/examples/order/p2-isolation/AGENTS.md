# Order buyer and tenant isolation

Use only local evidence. Preserve all School and dated Order bound inputs.
This revision adds commerce_platform.tenant_key, with customer_order scoped by its
existing commerce_platform relation and order_item scoped through its parent.
Evaluate this exact model with the local generator before generation. Render
scoped Assist locally; never inspect generated library sources for API discovery.

Trusted sessions come from application-owned server configuration, not request
JSON. The application facade must validate identity, reject forged tenant/buyer,
unknown/forbidden fields and invalid bounds, and build every Order query from the
trusted tenant root and buyer. No unscoped query followed by application filtering.
Use complete scoped loads before audited writes. Reject foreign order/item IDs
without writes, and scope summaries/counts/retained sets consistently.

Use real generated audited seed mutations, provider SQL and independent read-only
SQLite oracles. State that this is application-facade enforcement, not automatic
row-level security for arbitrary raw Q access. Retain published/workspace runtime
qualifications and require exact resolved artifacts. New isolation receipts must
record the revised model separately from the retained 119/119 core model baseline.
