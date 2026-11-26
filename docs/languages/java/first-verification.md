---
slug: /languages/java-first-verification
title: Java First Verification
description: Verify the generated TeaQL Java workspace, trusted context, provider execution, intent, audit, and regeneration.
---

# Java First Verification

Run the shared [School SQLite example](/docs/core/getting-started/school-seven-runtimes)
from a checkout of `teaql-io-site`:

```bash
npm run verify:school -- --language java
```

The complete [Java application](/examples/school/java/SchoolCheck.java) uses the same School
model as the other six runtimes. The runner generates and builds the workspace,
checks root/constant bootstrap twice, saves a school with an audit reason, then
starts a new process to read it back. An independent SQLite checker verifies
persisted fields and relationships after every phase. Logs, exit codes and row
snapshots are retained under `artifacts/school/`.

Verify the generated application in this order:

1. Record the generator, Maven plugin, emitted TeaQL runtime, JDK, framework, and provider versions.
2. Build and test the generated library and application without editing generated files.
3. Install the generated Runtime Module and invoke context-scoped Ensure Schema explicitly.
4. Repeat schema setup and prove root/constant bootstrap is idempotent.
5. Execute a bounded generated query with non-empty comment and purpose.
6. Create and update a generated entity with an audit reason, then read it back through the provider.
7. Exercise Checker/Fix and prove invalid input is rejected before provider mutation.
8. Change one model field, regenerate, and review the generated diff.

Use [Cross-language Conformance Status](/docs/reference/conformance-status) for
the current evidence vocabulary and the
[Java Compatibility Archive](/docs/reference/java-compatibility) only to
compare historical failure signatures. A successful build is narrower than
provider execution; local-source success is narrower than a clean
released-package consumer.

Continue with [Java Business Scenarios](/docs/languages/java-scenarios).
