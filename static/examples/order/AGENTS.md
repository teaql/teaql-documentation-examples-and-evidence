# Order workflow examples

The Order first flow has seven native console implementations with eight cases
each and an independent SQLite oracle. Preserve immutable historical receipts.
Only a complete source-bound native run may receive a PASS; model evaluation or
Assist output alone is not execution evidence.

Follow the repository AGENTS.md and the TeaQL Agent Kit. Evaluate the complete
model before generation. Read the generated application guide, then entity/action
Assist and the fields used by the implementation. Never inspect generated
domain-library source for API discovery or change generated library files.

Implement the eight `firstFlow.cases` from scenario-catalog.json in every native
console before adding framework integrations. Use fixture.json and the independent
expectations.json. Keep persisted business fields in snake_case in the fixture;
obtain language-specific accessors from Assist, not mechanical translation.

Use real SQLite, explicit Runtime Module schema initialization, generated audited
mutations and bounded queries with comment and purpose. Seed through the generated
API. The independent database oracle must be read-only. A minimal projection is
only for load-state tests; fully reload every entity that will be modified.

Money is integer USD cents for this fixture. Validate quantities and compute line
and order totals in application-owned code with checked arithmetic. The model
does not automatically enforce those rules. Load at most maxItems + 1 children
and reject overflow before recomputing the total; never calculate a total from a
truncated child preview. One edit must use one proven provider transaction.

Value, SQL NULL, empty text and NotLoaded have separate assertions. Both eval and
the null-only default must expose NotLoaded. Preserve native exception/panic
evidence with the missing access path; a generic nonzero process exit is not
enough. Keep negative probes isolated so a panic cannot hide later cases.

Do not treat omitted items as deletions or buyer_reference filters as tenant
authorization. Stock reservations and trusted tenant/actor cases require an
explicit model/fixture extension and a new evaluated model revision.

Build published runtimes first. Keep School evidence unchanged. Its Go,
TypeScript, Rust, Python and .NET pending-release qualifications remain attached
to that exact School receipt; they are neither Order passes nor proof that every
Order case needs a workspace fix. Preserve release failures before recording any
explicitly selected workspace result, source identity and resolved package hashes.

Every new Order execution receipt must bind model, fixture, expectations,
application sources, runner and runtime identities, and distinguish native
SQLite from HTTP, browser/TFP, Apple UI and other database evidence.
