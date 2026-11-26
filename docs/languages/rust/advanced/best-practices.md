---
slug: /rust/best-practices
title: Rust Best Practices
sidebar_position: 4
description: Recommended TeaQL Rust patterns for generated APIs, runtime context, DDD behavior, and persistence boundaries.
---

# TeaQL Rust Best Practices

TeaQL Rust keeps the Java TeaQL programming model, but makes runtime boundaries
more explicit. Generated APIs should carry the business vocabulary, while
application code owns orchestration, provider setup, and persistence timing.

## 1. Repository API Isolation

TeaQL Rust enforces strict architectural boundaries by isolating Repository APIs from the application layer. The generated `<entity>_repository()` methods are intentionally hidden (using `#[doc(hidden)]` and private traits like `TeaqlRepositoryProvider`). 

Application code should **never** attempt to access repositories directly. Instead, you must use:
- Generated `Q::...` API for querying data.
- Entity graph boundaries (like `merchant.audit_as("Save operation").save(&context).await?`) for persistence.

This structural restriction ensures that all data access goes through the proper domain model, interceptors, and request policies, preventing application code from circumventing DDD invariants.

## 2. Start With Runtime Assembly

Register generated metadata, repositories, behavior registries, and the selected
database provider before running queries.

```rust
let mut context = teaql_runtime::UserContext::new()
    .with_module(crm_erp_service::module())
    .with_repository_registry(crm_erp_service::repository_registry())
    .with_repository_behavior_registry(crm_erp_service::behavior_registry());

context.use_postgres_provider(PgMutationExecutor::new(pg_pool));
context.ensure_schema().await?;
```

`ensure_schema()` belongs at startup or test setup time. It should not be hidden
inside a domain method.

## 3. Install Platform Policy at Runtime Assembly

Use `RequestPolicy` when a rule protects the whole platform rather than one
entity. Tenant isolation, raw SQL restrictions, page-size caps, and sensitive
read audit should be installed on `UserContext`, close to provider registration.

```rust
let context = teaql_runtime::UserContext::new()
    .with_module(crm_erp_service::module_with_behaviors_and_checkers())
    .with_request_policy(CrmRequestPolicy);
```

Entity-specific defaults still belong in repository behavior. Platform policy
gets the last runtime decision before the request reaches the repository.

## 4. Prefer Generated `Q` APIs

Use generated query methods before raw SQL or ad-hoc repository code.

```rust
let merchants = Q::merchants().with_names_contain("TeaQL")
    .select_platform_with(Q::platforms().comment("Query platforms").purpose("Load data").select_self())
    .comment("Query merchants").purpose("Load data")
    .execute_for_list(&context)
    .await?;
```

For repeated subqueries, wrap them in helper functions:

```rust
fn active_merchants() -> MerchantRequest {
    Q::merchants().with_statuses_are_active()
        .select_self()
}
```

## 5. Keep Domain Behavior Lightweight

TeaQL supports DDD-style typed return values. A query can return a project-defined
behavior type, and application code can call the behavior immediately after
loading.

```rust
struct OperableMerchant {
    inner: Merchant,
}

impl OperableMerchant {
    fn open_store(&mut self) -> &mut Self {
        self.inner.update_status_id(MerchantStatus::active_id());
        self
    }
}

let mut merchant = Q::merchants()
    .with_names_are("TeaQL Store")
    .return_type::<OperableMerchant>()
    .comment("Query merchants").purpose("Load merchant for store opening")
    .execute_for_one(&context)
    .await?
    .expect("merchant should exist");

merchant.open_store();
merchant.inner.audit_as("Save operation").save(&context).await?;
```

The domain behavior changes state. The application/service boundary decides when
to persist.

Avoid this pattern:

<!-- doc-contract-ignore: intentional persistence-coupled anti-pattern. -->
```rust
impl OperableMerchant {
    async fn open_store(&mut self, context: &impl TeaqlRuntime) -> Result<()> {
        self.inner.update_status_id(MerchantStatus::active_id());
        self.inner.save(context).await?;
        Ok(())
    }
}
```

That version couples business behavior to persistence and makes the behavior
harder to unit test. Keep behavior methods small, deterministic, and free of
database I/O when possible.

## 6. Use Graph Save at the Boundary

Generated entities expose graph save helpers such as:

```rust
merchant.audit_as("Save operation").save(&context).await?;
```

Use graph save from application services, command handlers, tests, or workflow
boundaries. That keeps domain methods focused on invariants and state
transitions.

## 7. Use `E` for Safe Value Access

Use generated `E` expressions for long object chains instead of nested
`unwrap()` calls.

```rust
let platform_name = E::merchant(merchant)
    .get_platform()
    .get_name()
    .eval();
```

This keeps optional relation traversal readable and safer for AI-generated code.

## 8. Keep Provider Details Out of Business Logic

Provider selection belongs in runtime assembly. Current provider boundaries are:

- `teaql-provider-postgres`;
- `teaql-provider-mysql`;
- `teaql-provider-sqlite`;
- `teaql-provider-meilisearch` for search-backed experiments;
- `MemoryRepository` for fast tests that do not claim relational transaction
  or SQL compatibility.

Business logic should accept a runtime context or repository boundary, not build
database pools or choose providers itself.

## Summary

- Let generated `Q` and `E` APIs carry business vocabulary.
- Install platform-level request policy on `UserContext`.
- Keep domain behavior light and testable.
- Keep persistence at the application/service boundary.
- Register providers and run `ensure_schema()` during runtime setup.
- Use graph save intentionally after state transitions are complete.
