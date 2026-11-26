---
slug: /languages/java-quick-start
title: Java Quick Start
description: Evaluate a TeaQL model and generate a Java workspace using the current Maven plugin contract.
---

# Java Quick Start

Start with the complete
[Generate a Java Package](/docs/core/getting-started/generate-java-package)
workflow. It owns the current Maven plugin commands, input/output layout, and
report handling.

The minimum sequence is:

1. Read [Latest Versions](/docs/reference/latest-versions).
2. Evaluate the KSML model and repair the model when the Markdown report contains errors.
3. Query the live service catalog rather than assuming a fixed target list.
4. Generate the Java library and application workspace.
5. Read the generated application `AGENTS.md` and dependency manifest.
6. Build the generated workspace unchanged before adding application code.

For model-specific Q, E, Mutation, and field methods, request scoped generated
Assist. Do not inspect or patch generated domain-library source merely to
discover an API.

Continue with [Java First Verification](/docs/languages/java-first-verification).

## Learn through an Order

Follow the [Order tutorial](/docs/languages/java-order-tutorial#prepare) to download
a source-only example, build it with JDK 21/Maven, initialize SQLite and complete
your first read and audited quantity/total edit. The package pins published
1.555-RELEASE and includes the generated library and startup code. Continue with
bounded pages and expected results in the same tutorial. Use the [Order API usage guide](/docs/reference/order-api-usage)
for result shapes and the [native troubleshooting table](/docs/languages/java/debugging#order-troubleshooting)
for recovery. The [coverage matrix](/docs/reference/seven-language-doc-coverage)
keeps remaining writing and clean-machine packaging gaps visible. Existing runtime
pending-release and generator-deployment qualifications remain in place.
