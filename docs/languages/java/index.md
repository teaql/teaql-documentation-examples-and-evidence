---
title: Java Runtime Guide
description: The standard TeaQL Java journey from generation through verification, scenarios, and runtime customization.
---

# Java Runtime Guide

Java is a Tier 1 TeaQL runtime for enterprise services and the broadest
database matrix. It follows the same generated Q, E, Mutation, context, audit,
Checker/Fix, Runtime Module, and explicit Ensure Schema contract as the other
six runtimes.

## Start here

1. [Java Quick Start](/docs/languages/java-quick-start) — evaluate a model and generate the current Java workspace.
2. [Java First Verification](/docs/languages/java-first-verification) — verify the generated dependency set, build, startup, query, and audited mutation.
3. [Java Business Scenarios](/docs/languages/java-scenarios) — find the maintained query, relation, aggregate, expression, and mutation guides.
4. [Java Customization](/docs/languages/java-customization) — extend context and infrastructure without editing generated domain files.
5. [Java Debugging and Observability](./debugging) — inspect safe SQL evidence, traces, mutation audit, telemetry, and tenant policy.

The detailed [Java Runtime Overview](/docs/java/overview) explains module and
framework boundaries. Use [Latest Versions](/docs/reference/latest-versions)
for coordinates and
[Cross-language Conformance Status](/docs/reference/conformance-status) for
shared capability evidence.

## Evidence boundary

Java has broad provider and framework evidence, but a module name or generated
target is not a support-lifetime commitment. Verify the exact generated
workspace and intended database/framework combination using the
[Java Compatibility Guide](/docs/reference/java-compatibility). Older blocked
and passing campaigns remain available in the
[Verification Evidence archive](/docs/reference/verification-evidence), but do
not override the current conformance snapshot.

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

## Compare Java data-access approaches

Evaluating a [MyBatis alternative for Java order pages](/blog/teaql-vs-mybatis-order-page-example)?
Start with the mapper/generated-API tradeoffs, then use the qualified native Order
tutorial above. The comparison is not a migration-cost or performance benchmark.
