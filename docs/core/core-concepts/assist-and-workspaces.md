---
title: Assist and Generated Workspaces
description: How model-aware Assist and generated workspace targets align across TeaQL's seven runtimes.
---

# Assist and Generated Workspaces

Source generation and AI Assist must come from the same model descriptors and
generated API inventory. Handwritten parallel API descriptions are not an
independent source of truth.

## Ten Assist capabilities

The current conformance model defines ten scopes for every runtime:

1. Create
2. Query, including field-level progressive disclosure
3. Update
4. Delete
5. List/page
6. Expression
7. Debug
8. Tool API
9. Runtime customization
10. Ensure Schema

Each scope must teach the generated language-native lifecycle and required
negative cases. The publication evidence level can differ by scope: the older
nine-scope matrix has retained published evidence, while Ensure Schema has its
own later render, compilation, and execution gate. Consult the pinned
conformance source before describing all ten as one published evidence class.

## Progressive API discovery

For application work:

1. Request entity/action Assist.
2. Request field-level Assist only for fields being used.
3. Compile the handwritten caller against generated output.
4. Treat missing or contradictory guidance as an Assist defect instead of guessing a method.

Generated application `AGENTS.md` files define the editing boundary. Generated
domain-library source is not the normal API-discovery path.

## Workspace baseline

All seven runtimes have library/core and console targets in the committed
inventory. Web/server and app/mobile targets are intentionally asymmetric.
The current target names are generated into the
[Cross-language Conformance Status](/docs/reference/conformance-status#generated-workspace-targets)
page.

A target being listed proves discoverability and structure, not successful
build, execution, publication, or long-term support. Console generation is the
minimum common baseline; every runtime's console should consume its matching
core library, install the Runtime Module, and pass a native startup gate.

## Regeneration boundary

Model, generator version, and runtime selection are inputs. Generated areas
must regenerate deterministically without overwriting declared
application-owned code. Review dependency, public API, and schema metadata
diffs before accepting a regenerated workspace.

Use the [Agent Workflow](/docs/agent/using-teaql-with-ai-coding-tools) for the
full model → evaluate → generate → implement → verify loop.
