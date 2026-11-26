<!-- ephemeral -->

# Java Assist — Update `Tenant Commerce Platform`

Load the current row and its original optimistic version. Never reconstruct an
entity from an ID/version supplied by a client. Only the model-derived writable
scalar arguments below may be changed.

An entity update is not a partial DTO patch. Load every scalar field before
modification so checker rules can validate the complete business state. Never
use `WithMinimalFields()` or a reduced projection for an entity that will be saved.

```java
package com.example.orderworkflowservice;

import io.teaql.core.UserContext;
import com.example.orderworkflowservice.commerceplatform.CommercePlatform;

public final class CommercePlatformUpdateService {
    private CommercePlatformUpdateService() {}

    public static CommercePlatform update(
            Long id,
            java.lang.String name,
            java.time.LocalDateTime createTime,
            java.time.LocalDateTime updateTime,
            java.lang.String tenantKey,
            java.lang.Integer reservationSequence,
            boolean throwIfMissing,
            UserContext context) {
        var entity = Q.commercePlatforms()
                .withIdIs(id)

                .comment("what: load current Tenant Commerce Platform for update")
                .purpose("why: preserve original version for optimistic locking")
                .executeForOne(context);
        if (entity == null) {
            if (throwIfMissing) {
                throw new IllegalArgumentException("Tenant Commerce Platform not found: " + id);
            }
            return null;
        }

        entity.updateName(name);
        entity.updateCreateTime(createTime);
        entity.updateUpdateTime(updateTime);
        entity.updateTenantKey(tenantKey);
        entity.updateReservationSequence(reservationSequence);

        entity.auditAs("Update Tenant Commerce Platform for the requested business operation")
                .save(context);
        return entity;
    }
}
```

Compile the source unchanged. Prove persistence and query-back, a conflict from
an independently loaded stale copy, null and throwing not-found behavior,
missing/blank audit rejection, and compilation failure for unknown or trusted
fields. Constant and relation updates require an explicitly selected generated
method; do not invent a generic setter.


## Multi-entity graph update: order_status_list

Load the full root and full child entities with the bounded relation selector from query field Assist. Do not reduce projections for entities that will be saved. Access a loaded child using `root.getOrderStatusList().get(0)`. For a new child constructed through its Create Assist, bind its required references and append it with `root.addOrderStatus(child)`; it is saved in the same root graph. Modify business fields through generated updaters and attach a non-empty audit reason. For graph-cascade runtimes save the root once through context; Rust uses the explicit transaction capability below. Swift children are value types: update the array element in place. Never substitute several independent root saves for one atomic graph save.

Verify a successful root-and-child commit, then independently advance the child version before saving an older loaded graph. Require an optimistic conflict and check that every earlier graph write rolled back. Keep the competing committed revision; do not implement rollback by compensating writes. Re-read with a fresh process and a read-only database oracle.


## Multi-entity graph update: customer_order_list

Load the full root and full child entities with the bounded relation selector from query field Assist. Do not reduce projections for entities that will be saved. Access a loaded child using `root.getCustomerOrderList().get(0)`. For a new child constructed through its Create Assist, bind its required references and append it with `root.addCustomerOrder(child)`; it is saved in the same root graph. Modify business fields through generated updaters and attach a non-empty audit reason. For graph-cascade runtimes save the root once through context; Rust uses the explicit transaction capability below. Swift children are value types: update the array element in place. Never substitute several independent root saves for one atomic graph save.

Verify a successful root-and-child commit, then independently advance the child version before saving an older loaded graph. Require an optimistic conflict and check that every earlier graph write rolled back. Keep the competing committed revision; do not implement rollback by compensating writes. Re-read with a fresh process and a read-only database oracle.


## Multi-entity graph update: inventory_list

Load the full root and full child entities with the bounded relation selector from query field Assist. Do not reduce projections for entities that will be saved. Access a loaded child using `root.getInventoryList().get(0)`. For a new child constructed through its Create Assist, bind its required references and append it with `root.addInventory(child)`; it is saved in the same root graph. Modify business fields through generated updaters and attach a non-empty audit reason. For graph-cascade runtimes save the root once through context; Rust uses the explicit transaction capability below. Swift children are value types: update the array element in place. Never substitute several independent root saves for one atomic graph save.

Verify a successful root-and-child commit, then independently advance the child version before saving an older loaded graph. Require an optimistic conflict and check that every earlier graph write rolled back. Keep the competing committed revision; do not implement rollback by compensating writes. Re-read with a fresh process and a read-only database oracle.


## Multi-entity graph update: stock_reservation_list

Load the full root and full child entities with the bounded relation selector from query field Assist. Do not reduce projections for entities that will be saved. Access a loaded child using `root.getStockReservationList().get(0)`. For a new child constructed through its Create Assist, bind its required references and append it with `root.addStockReservation(child)`; it is saved in the same root graph. Modify business fields through generated updaters and attach a non-empty audit reason. For graph-cascade runtimes save the root once through context; Rust uses the explicit transaction capability below. Swift children are value types: update the array element in place. Never substitute several independent root saves for one atomic graph save.

Verify a successful root-and-child commit, then independently advance the child version before saving an older loaded graph. Require an optimistic conflict and check that every earlier graph write rolled back. Keep the competing committed revision; do not implement rollback by compensating writes. Re-read with a fresh process and a read-only database oracle.


---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact JAVA generated and
runtime APIs. Discover APIs through the generated application AGENTS.md and progressive
model-aware Assist. Do not inspect generated domain-library source.

- Do not create plurals by appending `s` or `es`; use the centralized generated plural.
- Human and non-human entities use different generated predicate vocabularies. Preserve
  forms such as “who are active” and “whose email is”; never infer them from English.
- Configure filters, projection, paging, and other query options before `purpose(...)`.
  Comment may appear anywhere in the chain. Purpose enters the executable stage; execution
  requires both values, but comment does not have to immediately precede purpose.
- Every execute/list/stream and every save accepts exactly one context argument:
  `UserContext`. Name that argument `context`, never `runtime`; data services and global
  policy are injected when the context is built. Reserve `runtime` for process-level
  runtime ownership, provider/pool setup, and module assembly.
- Tenant, merchant, identity, permissions, request policy, purpose policy, hard limit,
  and continuous-page cursor policy come only from trusted context, never dynamic JSON or TFP.
- If the required operation is absent after current entity/action and required field
  Assist, stop that path and report MISSING_ASSIST. Do not guess an API or search the
  generated library as a fallback.
- Create each application-owned source file once. After its first compile attempt,
  repair only the smallest block identified by the exact compiler or test diagnostic.
  Preserve unrelated code; do not rewrite the complete file as an error-recovery loop.
- Before a repair that would replace more than 25% of an existing application file,
  stop and report LARGE_REWRITE_REQUEST with the file, exact diagnostic, reason, and
  estimated scope. Initial creation and model-driven regeneration are not repairs.

Capability: `update`.

- Load the tenant-scoped current entity first so its original version participates
  in optimistic locking; do not reconstruct versioned state from untrusted JSON.
- Allow-list writable fields, attach the generated audit-reason API, and save with
  the same UserContext. Add a stale-version rejection test.
