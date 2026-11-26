---
slug: /languages/rust-quick-start
title: Rust Quick Start
description: Generate and run a TeaQL Rust workspace using the current Cargo client contract.
---

# Rust Quick Start

Follow the maintained
[Rust Quick Start](/docs/core/getting-started/quick-start-rust) for the current
Cargo client commands, workspace layout, SQLite path, and regeneration loop.

The minimum sequence is:

1. Read [Latest Versions](/docs/reference/latest-versions).
2. Evaluate the model and repair KSML diagnostics before generation.
3. Query the live target catalog and generate library plus application workspaces.
4. Read the generated application `AGENTS.md` and Cargo manifests.
5. Build and test generated output unchanged.
6. Run the application with explicit Runtime Module installation and Ensure Schema.

Use scoped Assist for exact model-derived methods instead of searching or
editing the generated domain library.

Continue with [Rust First Verification](/docs/languages/rust-first-verification).

## Learn through an Order

Follow the [Order tutorial](/docs/languages/rust-order-tutorial#prepare) to download
the first-flow source package, build with Rust 1.97.1 and locked public TeaQL
5.0.7 crates, initialize SQLite and complete the first read/edit/readback.
Later page/advanced recipes keep their workspace and pending-release requirements. Use the [Order API usage guide](/docs/reference/order-api-usage)
for result shapes and the [native troubleshooting table](/docs/languages/rust/debugging#order-troubleshooting)
for recovery. The [coverage matrix](/docs/reference/seven-language-doc-coverage)
keeps remaining writing and clean-machine packaging gaps visible. Existing runtime
pending-release and generator-deployment qualifications remain in place.
