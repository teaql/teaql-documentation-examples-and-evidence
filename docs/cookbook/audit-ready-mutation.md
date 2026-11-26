---
title: Audit-Ready Mutation
description: Perform a TeaQL write with explicit business intent, transaction ownership, and verification evidence.
verification_status: version-sensitive
verified_version: seven-runtime-mutation-and-runtime-custom-baselines-2026-09-28
authority: generated-mutation-runtime-custom-assist-and-conformance-evidence
owner: runtime-audit-and-cookbook-maintainers
update_trigger: mutation-audit-transaction-provider-or-generated-api-change
---

# Audit-Ready Mutation

**Evidence status:** all seven runtimes retain executable conformance for
mandatory audit intent, audited create/update/delete flows, optimistic
conflicts, and the separate raw/application audit paths. Provider transaction,
sink durability, masking, and rollback still require evidence for the exact
runtime/provider/application combination being shipped.

## Problem

Change an entity while preserving who initiated the operation, why the state
changed, and which transaction owns the write.

Use this recipe for application mutations. Do not use a generated entity as a
place to hide request identity, authorization, or transaction policy.

## Inputs

- A generated entity and its exact update methods.
- A request-scoped `UserContext` carrying application identity and policy.
- A provider/runtime that supports the required transaction behavior.
- A concrete audit description meaningful to an operator or reviewer.

Request entity/update Assist before choosing an update method. Generated method
names vary with the model and target stack.

## Java Path

Keep transaction ownership at the service/use-case boundary:

```java
@Transactional
public void confirmOrder(CustomUserContext ctx, Order order) {
    order.updateStatusToConfirmed();
    order.auditAs("Confirm customer order").save(ctx);
}
```

The exact `updateStatusToConfirmed()` method is illustrative. Use the method
emitted by the current generated entity.

For several saves that must commit together, keep them inside the same service
transaction:

```java
@Transactional
public void confirmOrderAndReserveStock(
        CustomUserContext ctx, Order order, Stock stock) {
    order.updateStatusToConfirmed();
    order.auditAs("Confirm customer order").save(ctx);

    stock.updateReservedQuantity(order.getTotalQuantity());
    stock.auditAs("Reserve stock for confirmed order").save(ctx);
}
```

## Rust Path

Rust graph saves carry audit intent on the entity persistence chain:

```rust
order
    .audit_as("Confirm customer order")
    .save(&ctx)
    .await?;
```

For graph writes, confirm that the registered provider implements the
transaction capability required by the runtime. Do not assume that a memory or
experimental provider has the same rollback guarantees as a relational
provider.

## Verification

Verify more than successful return:

1. Reload the entity with a query carrying `comment` and `purpose`.
2. Confirm the intended state and optimistic-lock version.
3. Inspect the configured audit sink/log for identity and business intent.
4. Force a validation or child-write failure and confirm transaction rollback.
5. Confirm no sensitive payload is exposed by the selected log level.
6. Capture mutation-only safe SQL evidence and check operation, elapsed time,
   affected rows, and native error category.
7. Prove RuntimeTelemetry exporter failure does not suppress or replace the
   application audit sink.

## Failure Modes

| Symptom | Likely cause | Fix |
|---|---|---|
| Save rejected for missing audit | Persistence chain has no audit intent. | Add a concrete `auditAs` / `audit_as` before save. |
| Update method missing | Handwritten code guessed a generated method. | Request focused update Assist and use its exact method. |
| Partial multi-entity write | Transaction boundary is missing or provider semantics differ. | Add/verify the application transaction and provider capability. |
| Audit entry lacks actor | Request context was created without project identity integration. | Populate and test the application `UserContext` identity boundary. |
| Sensitive data in logs | Payload logging or masking policy is unsafe. | Reduce log detail and configure masking before production. |

## References

- [Mutation diagnostics](/docs/core/core-concepts/debugging-observability#diagnose-mutation-and-audit)
- [Debugging and governance checklist](/docs/reference/debugging-checklist)
- [Java Mutation API](/docs/java/mutation-api/create-update-delete)
- [Java Custom Audit Trail](/docs/java/runtime/custom-audit-trail)
- [Rust Transactions](/docs/rust/transactions)
- [Rust Audit Log Reference](/docs/rust/audit-log-reference)
