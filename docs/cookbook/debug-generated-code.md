---
title: Debug Generated Code Safely
description: Separate generation failures from runtime SQL, relation, audit, telemetry, and policy diagnostics without editing generated TeaQL code.
verification_status: version-sensitive
verified_version: generator-20260710.110004-java-1.525-RELEASE-rust-4.1.1
authority: maintained-golden-path-and-diagnostics-evidence
owner: generator-runtime-and-cookbook-maintainers
update_trigger: diagnostic-report-generated-layout-or-debug-workflow-change
---

# Debug Generated Code Safely

**Evidence status:** This procedure was applied while classifying the recorded
Java generator/runtime blockers and Rust generated-workspace findings. Repeat
it and retain fresh evidence for every new failure.

## Problem

A compiler or runtime failure points into generated code, and you need to find
the real source without creating a patch that disappears on regeneration.

If the code already builds and the problem is a Query, Facet, aggregate, deep
relation, Mutation, audit, telemetry, or tenant-policy result, use
[Debugging, Audit, and Observability](/docs/core/core-concepts/debugging-observability)
instead. Generated-code diagnosis finds the responsible model/template/API
boundary; runtime evidence explains what an executable operation actually did.

## Diagnostic Workflow

1. Reproduce the failure from a clean evaluation and generation.
2. Read the complete Markdown report if one exists.
3. Identify the first handwritten-to-generated API boundary in the stack.
4. Request focused Assist for the entity/action/field and record its contract.
5. If Assist and compiler diagnostics cannot establish a framework defect,
   request explicit authorization for a bounded generated-source inspection.
   Then step through without editing generated source.
6. Classify the cause as model, generator/configuration, version alignment,
   handwritten caller, or runtime/provider behavior.
7. Fix the responsible input and regenerate.
8. Confirm the fix survives another clean regeneration.

## Useful Evidence

- model element and generated file path;
- generator/client and runtime versions;
- exact generated signature;
- application call site;
- query `comment` and `purpose` or mutation audit description;
- provider and framework configuration;
- first compiler/runtime error;
- minimal reproducer.

## Never Do This

- Add a guessed method to a generated entity.
- Remove intent or audit enforcement from generated builders.
- Patch generated dependencies without aligning the generator/template.
- Hide a model error with handwritten schema or mapper changes.
- Report only the last stack-trace line when a Markdown report exists.

## References

- [Java Debugging Generated Code](/docs/java/troubleshooting/debugging-generated-code)
- [Seven-language runtime debugging](/docs/core/core-concepts/debugging-observability)
- [Debugging and governance checklist](/docs/reference/debugging-checklist)
- [Regenerate and Review](/docs/core/getting-started/regenerate-and-review)
- [Diagnostics Catalog](/docs/reference/error-codes)
