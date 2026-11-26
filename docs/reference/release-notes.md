---
title: Release Notes
description: Entry point and publication requirements for TeaQL version and component release notes.
verification_status: provisional
verified_version: release-index-reviewed-2026-07-14
authority: maintained-site-release-posts-compatibility-and-migration-pages
owner: release-and-documentation-maintainers
update_trigger: component-release-release-note-publication-or-changelog-change
---

# Release Notes

The maintained [Changelog](/docs/reference/changelog) records the current
component baseline and version-scoped historical material. Blog posts explain
context, but version-sensitive upgrade decisions must also be captured in
compatibility, migration, and verification pages.

## Current Entry Points

- [TeaQL 1.0.0 Release Notes](/blog/teaql-1-0-0-release)
- [Rust v0.7.0 Release](/blog/teaql-rust-v070-release)
- [Java Runtime Modular Refactor](/blog/java-runtime-modular-refactor)
- [Spring Boot 4.1 Support](/blog/spring-boot-4-1-support)
- [Why TeaQL Rust Removed SQLx](/blog/why-teaql-rust-removed-sqlx)

These posts were written at different points in the product's evolution. Old
dependency names, versions, or commands may no longer match the current
generator. Confirm operational details through maintained reference pages and
the installed client.

## Required Release-Note Structure

Every new release note should include:

1. Release date and component versions.
2. Supported or tested compatibility baseline.
3. Added capabilities.
4. Changed behavior.
5. Deprecated and removed surfaces.
6. Generated API impact.
7. Configuration and environment changes.
8. Provider, schema, and transaction impact.
9. Security or audit impact.
10. Upgrade and rollback links.
11. Verification commands and known limitations.
12. Lifecycle impact: unchanged, newly supported, deprecated, or EOL. A support
    label also requires the dates and scope defined by
    [Support Lifecycle](/docs/reference/support-lifecycle).

## Publication Workflow

For each release:

1. Publish the narrative release note.
2. Update the [Compatibility Matrix](/docs/reference/compatibility-matrix).
3. Add version-specific [Migration Notes](/docs/reference/migration-notes) for breaking behavior.
4. Verify the Java and/or Rust golden path.
5. Update command, configuration, environment, and diagnostic references.
6. Record generated diff and build/test evidence.

## Changelog Status

A maintained version index now exists, but upstream component history is still
incomplete: current artifact versions do not all have aligned immutable tags,
publication dates, and release notes. The Changelog therefore distinguishes a
verification snapshot from a release date and records unknown history without
inventing it.
