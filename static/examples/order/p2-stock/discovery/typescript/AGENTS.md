# TeaQL typescript console application instructions

Model: `order-workflow-service`. Scope: `typescript-app-console`.

Read README.md and the application-owned composition root before editing.
Keep generated domain-library files unchanged. Do not inspect, grep or
recursively search generated sources to discover APIs. Use current scoped
Assist and exact compiler diagnostics; if an operation is missing, report
MISSING_ASSIST with entity, action, field and diagnostic.

Use the original evaluated KSML file as <model>. Discover an entity/action
first, then request field-level query help only for fields being used:

```text
cargo teaql typescript-assist-query/<entity> --input <model>
cargo teaql typescript-assist-query/<entity>.<field> --input <model>
cargo teaql typescript-assist-create/<entity> --input <model>
cargo teaql typescript-assist-update/<entity> --input <model>
cargo teaql typescript-assist-expression/<entity> --input <model>
cargo teaql typescript-assist-ensure-schema --input <model>
cargo teaql typescript-assist-runtime-custom --input <model>
```

Exact KSML entities:

- `commerce_platform`
- `order_status`
- `customer_order`
- `order_item`
- `inventory`
- `stock_reservation`

Every bounded query declares non-empty comment and purpose and executes
through one trusted context named context. Every save has a non-empty audit
reason. Tenant, actor, policy and provider resources come from that context,
never writable business JSON. Installing the Runtime Module is passive;
reconcile schema explicitly through the complete module when the application
owns startup. Use the real provider and verify persistence after restart.

Reload complete scalar state before mutation. A reduced projection is not
an update DTO. Preserve Value, loaded Null and NotLoaded; a null-only default
must not hide missing projections. Use the native transaction contract for
multi-entity saves, not a sequence of independent commits.

Business logic belongs in editable application files. After the first build,
repair the smallest block identified by compiler or test diagnostics. Record
exact commands, dependency resolution, failures and database evidence. Keep
published-runtime results separate from workspace fixes awaiting release.
