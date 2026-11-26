---
title: Java API Map
description: Map of generated Java APIs, teaql-java runtime contracts, and supported handwritten extension boundaries.
verification_status: version-sensitive
verified_version: generator-20260710.110004-teaql-java-1.525-RELEASE-maven-plugin-1.1.1
authority: generated-java-lib-core-and-teaql-java-1.525-release-source
owner: java-runtime-and-generator-maintainers
update_trigger: generated-java-shape-runtime-interface-or-generator-target-change
---

# Java API Map

Use this page to decide which API surface to inspect before writing Java code.
Exact entity and request methods are model-generated; never infer a method name
from a field name or from another generated project.

| Need | Primary API | Where to inspect | Application use |
|---|---|---|---|
| Start a typed query | Generated `Q` facade | Generated `Q.java` | Yes; preferred entry point. |
| Filter, select, order, or enhance | Generated `<Entity>Request<T>` | Generated request source | Yes; use only emitted methods. |
| Execute a read | `BaseRequest.purpose(...)` → `ExecutableRequest<T>` | `teaql-core` plus generated request | Yes; non-empty `comment` and `purpose` must both be present before execution, in either order. |
| Read or change entity fields | Generated entity getters and `updateXxx(...)` methods | Generated entity source | Yes; inspect exact names first. |
| Persist, delete, or recover | `Entity.auditAs(...)` → `Audited<T>` | `teaql-core` `Entity` and `Audited` | Yes; an audit description is mandatory. |
| Execute through a context | `UserContext` | `teaql-core` | Yes, normally through generated terminal methods. |
| Enforce request policy | `RequestPolicy` | `teaql-core` | Supported handwritten extension point. |
| Assemble a runtime context | `ContextAssembler`, `TeaQLUserContextFactory` | `teaql-core` SPI and `teaql-runtime` | Supported integration boundary. |
| Register/query providers | `DataServiceRegistry`, executor capability interfaces | `teaql-core` and provider module | Infrastructure integration boundary. |
| Ensure a provider schema | `SchemaExecutor.ensureSchema(...)` | Selected provider module | Controlled setup/admin boundary. |
| Change generated dispatch internals | `internalSet`/`internalGet` or similarly marked internals | Generated/runtime source | No; framework-internal and generator-owned. |

## Query Shape

```java
SmartList<UserInfo> users = Q.userInfo()
    .withName(Operator.CONTAIN, "Ada")
    .comment("Filter users by display name")
    .purpose("Render the user directory")
    .executeForList(userContext);
```

The concrete facade name, filter method, operator overloads, selection methods,
and return type come from generated source. `purpose(...)` returns the runtime
`ExecutableRequest<T>` that exposes `executeForList`, `executeForOne`,
`executeForStream`, and `aggregation` in teaql-java `1.525-RELEASE`.

## Mutation Shape

```java
user.updateName("Ada Lovelace")
    .auditAs("Correct the user's display name")
    .save(userContext);
```

Only use an `updateXxx(...)` method that exists on the generated entity.
`auditAs(...)` produces `Audited<T>`, which owns `save`, `delete`, and `recover`.

## Generated, Runtime, and Handwritten Boundaries

- Generated: `Q`, entities, request types, expressions, checkers, metadata, and
  service configuration. Regenerate them; do not patch them.
- Runtime: intent wrappers, context contracts, policies, metadata contracts,
  executor capabilities, and provider SPIs. Depend on public interfaces rather
  than framework-internal methods.
- Handwritten: controllers, services, policies, `ContextAssembler`
  implementations, provider wiring, and domain orchestration outside generated
  directories.

## Current Verification Limitation

The API shapes above were reviewed against generator `20260710.110004` and
teaql-java `1.525-RELEASE`. That July 2026 Golden Path was not executable: its
generated POM used a stale SQLite artifactId and its entity dispatch methods
did not match that runtime. This is historical evidence, not a current Java
blocker. Use generated source and model-aware Assist for method discovery, and
use [Cross-language Conformance Status](/docs/reference/conformance-status/) for current
committed capability evidence. See the
[Diagnostics Catalog](/docs/reference/error-codes) for the archived failure
signatures.

## Related Guides

- [Java Overview](/docs/java/overview)
- [Java Runtime Extension Points](/docs/java/runtime/runtime-extension-points)
- [Create, Update, and Delete](/docs/java/mutation-api/create-update-delete)
- [Client Tools Cheat Sheet](/docs/reference/client-tools-cheat-sheet)
