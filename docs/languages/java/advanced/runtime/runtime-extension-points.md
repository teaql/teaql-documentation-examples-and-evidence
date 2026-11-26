---
slug: /java/runtime/runtime-extension-points
title: Java Runtime Extension Points
sidebar_position: 10
description: Customize TeaQL Java runtime behavior through UserContext, RequestPolicy, and framework-provided runtime beans.
---

# Java Runtime Extension Points

TeaQL Java projects customize runtime behavior through `UserContext`,
`RequestPolicy`, and framework-provided runtime beans.

This page describes the Java runtime extension points across Spring Boot,
Quarkus, Micronaut, and portable SQL deployments. Rust runtime extension points
are documented separately under the Rust section.

In teaql-java `1.525-RELEASE`, the modular runtime creates contexts through
`TeaQLUserContextFactory`. Project integration is discovered through Java
`ServiceLoader` implementations of `ContextAssembler`; the current source does
not bind the legacy `teaql.contextClass` Spring property. Register the
assembler in `META-INF/services/io.teaql.core.spi.ContextAssembler` (or with a
Java module service declaration) and mount the project facilities onto each
new context.

The project assembler and context extensions become the convergence point for
business runtime behavior.

## What Belongs in UserContext

Use `UserContext` to centralize:

- cache behavior;
- global or distributed locks;
- transaction helpers;
- integration with middleware;
- dynamic logging;
- dynamic statistics;
- observation and debugging;
- tenant and permission policy;
- localization and validation message behavior;
- audit metadata;
- read/write routing.

The goal is to avoid scattering runtime policies across controllers, repositories, and one-off service utilities.

## Resource Convergence

Business services should not each invent their own way to access infrastructure resources. The context gives the project a consistent place to expose shared resources.

```text
Controller / Service / Util
  -> CustomUserContext
  -> cache / lock / transaction / logging / audit / middleware
```

This keeps generated entity and query code framework-aware only through the runtime boundary.

## Dynamic Debugging

Runtime extension points are also useful for diagnostics:

- enable SQL logs for a request;
- inspect dynamic statistics;
- observe runtime behavior;
- capture request-scoped state;
- debug generated query execution.

## Request Policy Enforcement

TeaQL requests are built separately from execution. A request can be passed
around, composed, and returned from helper methods before it is finally made
executable with `.comment(...).purpose(...)` and executed through
`UserContext`.

The preferred policy extension point is `RequestPolicy`:

```java
public interface RequestPolicy {
    default void enforceSelect(UserContext context, SearchRequest<?> query) {}
    default void enforceInsert(UserContext context, Entity entity) {}
    default void enforceUpdate(UserContext context, Entity entity) {}
    default void enforceDelete(UserContext context, Entity entity) {}
    default void enforceRecover(UserContext context, Entity entity) {}
}
```

Use this interface to enforce project-level request and mutation policy:

- tenant or customer isolation;
- role and team visibility;
- region or data residency restrictions;
- sensitive-read audit;
- raw SQL restrictions;
- default page-size limits;
- protection against accidental unlimited scans.
- mandatory query `.comment()` / `.purpose()` declarations;
- mandatory mutation audit comments.

Example:

```java
public class MultiTalentRequestPolicy extends PurposeRequestPolicy {

    @Override
    public void enforceSelect(UserContext context, SearchRequest<?> request) {
        super.enforceSelect(context, request);

        if ("Candidate".equals(request.getTypeName())) {
            request.appendSearchCriteria(
                    request.createBasicSearchCriteria(
                            "customerAccount",
                            Operator.EQUAL,
                            ((MultiTalentUserContext) context).currentCustomerAccount()));
        }
    }
}
```

Install the policy through the runtime context or replace the framework bean:

```java
context.setRequestPolicy(new MultiTalentRequestPolicy());
```

This keeps query code focused on business intent while the runtime protects
infrastructure and customer data at the execution boundary.

For a longer case study, see
[Enforcing Request Policy at the Runtime Boundary](/blog/enforce-request-policy-multi-tenant-data-boundaries).

## Other Extension Points

`RequestPolicy` is the main boundary for protecting data access and mutation
intent. TeaQL also provides several smaller `UserContext` runtime hooks. Use
them only for the lifecycle stage they describe.

| Extension point | What it is for | Override or implement |
|---|---|---|
| Request policy enforcement | Add tenant filters, permission rules, page-size limits, raw SQL restrictions, intent checks, mutation audit checks, or sensitive-read audit before a request reaches the repository. | `RequestPolicy.enforceSelect(...)` and mutation policy methods |
| Before create | Fill create-time metadata, validate create-only rules, or audit a new entity before insert. | `UserContext.beforeCreate(EntityDescriptor descriptor, Entity entity)` |
| Before update | Check update permissions, inspect changed fields, fill update metadata, or audit an update before persistence. | `UserContext.beforeUpdate(EntityDescriptor descriptor, Entity entity)` |
| Before delete | Block unsafe deletes, require permission, or audit logical delete before persistence. | `UserContext.beforeDelete(EntityDescriptor descriptor, Entity entity)` |
| Before recover | Check permission and audit recovery of a logically deleted entity. | `UserContext.beforeRecover(EntityDescriptor descriptor, Entity entity)` |
| After load | Mask fields, attach request-scoped dynamic values, or observe sensitive reads after an entity is loaded. | `UserContext.afterLoad(EntityDescriptor descriptor, Entity entity)` |
| After persist | Clear custom runtime state, dispatch follow-up work, or record post-save audit after create/update/delete/recover succeeds. | `UserContext.afterPersist(BaseEntity item)` |
| Event dispatch | Send domain events to an event bus, message queue, or project-specific observer. | `UserContext.sendEvent(Object event)` |
| Error translation | Customize validation and checker messages for a project, language, or view model. | `UserContext.getNaturalLanguageTranslator(Entity entity)` |
| Translation service | Route translation requests to a project translator or external translation service. | `UserContext.translate(TranslationRequest request)` |
| Request initialization | Convert authenticated, server-verified identity and tenant state plus allowed request metadata such as trace ID or locale into the context. Raw headers/body are not authoritative tenant or permission sources. | `UserContextInitializer.init(UserContext userContext, Object request)` |
| Generic save validation | Validate entities submitted through generated base-service save endpoints. | `BaseService.validateEntityForSave(UserContext context, BaseEntity entity)` |
| Generic delete validation | Validate entities submitted through generated base-service delete endpoints. | `BaseService.validateEntityForDelete(UserContext context, Entity entity)` |
| Generic before save | Normalize or enrich an entity handled by the generated base service before it is saved. | `BaseService.beforeSave(UserContext context, BaseEntity item)` |

## Practical Rule

If a behavior is cross-cutting and project-specific, put it behind `UserContext` or a runtime extension rather than copying it into every controller or query method.
