# scalar_type_probe: expression

Canonical model: `scalar_type_probe`; C++ type: `ScalarTypeProbe`.

Use this action only after trusted Context/runtime and schema initialization. Choose writable fields from the [model/field index](../../ASSIST.md). The initialize/change callback accepts the typed model; implement the operation's explicit writable-field allow-list there. Do not mass-assign request JSON or accept runtime capabilities from input. Modeled roots/constants use governed startup reconciliation; these examples do not replace bootstrap.

The following is complete C++ source. It uses the generated require_value helper to report Result errors as exceptions; inspect the original Result first when typed error handling is needed.

```cpp
#include <scalar_type_conformance_service.hpp>
#include <cstdint>
#include <functional>
#include <optional>
#include <stdexcept>
#include <cstddef>
#include <string_view>
#include <utility>

namespace scalar_type_conformance_service::assist_workflows::scalar_type_probe {
inline auto readId(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getId().eval();
}
inline auto tryReadId(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getId().tryEval();
}
inline auto readTypePlatformId(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getTypePlatformId().eval();
}
inline auto tryReadTypePlatformId(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getTypePlatformId().tryEval();
}
inline auto readTypePlatform(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getTypePlatform().eval();
}
inline auto tryReadTypePlatform(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getTypePlatform().tryEval();
}
inline auto readRequiredString(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredString().eval();
}
inline auto tryReadRequiredString(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredString().tryEval();
}
inline auto readOptionalString(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalString().eval();
}
inline auto tryReadOptionalString(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalString().tryEval();
}
inline auto readLargeText(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getLargeText().eval();
}
inline auto tryReadLargeText(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getLargeText().tryEval();
}
inline auto readRequiredBoolean(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredBoolean().eval();
}
inline auto tryReadRequiredBoolean(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredBoolean().tryEval();
}
inline auto readOptionalBoolean(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalBoolean().eval();
}
inline auto tryReadOptionalBoolean(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalBoolean().tryEval();
}
inline auto readRequiredInteger(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredInteger().eval();
}
inline auto tryReadRequiredInteger(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredInteger().tryEval();
}
inline auto readOptionalInteger(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalInteger().eval();
}
inline auto tryReadOptionalInteger(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalInteger().tryEval();
}
inline auto readRequiredLong(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredLong().eval();
}
inline auto tryReadRequiredLong(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredLong().tryEval();
}
inline auto readOptionalLong(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalLong().eval();
}
inline auto tryReadOptionalLong(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalLong().tryEval();
}
inline auto readRequiredDecimal(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredDecimal().eval();
}
inline auto tryReadRequiredDecimal(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredDecimal().tryEval();
}
inline auto readOptionalDecimal(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalDecimal().eval();
}
inline auto tryReadOptionalDecimal(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalDecimal().tryEval();
}
inline auto readRequiredFloat(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredFloat().eval();
}
inline auto tryReadRequiredFloat(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredFloat().tryEval();
}
inline auto readOptionalFloat(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalFloat().eval();
}
inline auto tryReadOptionalFloat(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalFloat().tryEval();
}
inline auto readRequiredDouble(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredDouble().eval();
}
inline auto tryReadRequiredDouble(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredDouble().tryEval();
}
inline auto readOptionalDouble(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalDouble().eval();
}
inline auto tryReadOptionalDouble(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalDouble().tryEval();
}
inline auto readRequiredDate(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredDate().eval();
}
inline auto tryReadRequiredDate(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredDate().tryEval();
}
inline auto readOptionalDate(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalDate().eval();
}
inline auto tryReadOptionalDate(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalDate().tryEval();
}
inline auto readRequiredTime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredTime().eval();
}
inline auto tryReadRequiredTime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredTime().tryEval();
}
inline auto readOptionalTime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalTime().eval();
}
inline auto tryReadOptionalTime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalTime().tryEval();
}
inline auto readRequiredDatetime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredDatetime().eval();
}
inline auto tryReadRequiredDatetime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredDatetime().tryEval();
}
inline auto readOptionalDatetime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalDatetime().eval();
}
inline auto tryReadOptionalDatetime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalDatetime().tryEval();
}
inline auto readCreateTime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getCreateTime().eval();
}
inline auto tryReadCreateTime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getCreateTime().tryEval();
}
inline auto readUpdateTime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getUpdateTime().eval();
}
inline auto tryReadUpdateTime(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getUpdateTime().tryEval();
}
inline auto readRequiredJson(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredJson().eval();
}
inline auto tryReadRequiredJson(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getRequiredJson().tryEval();
}
inline auto readOptionalJson(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalJson().eval();
}
inline auto tryReadOptionalJson(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getOptionalJson().tryEval();
}
inline auto readVersion(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getVersion().eval();
}
inline auto tryReadVersion(const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return ::scalar_type_conformance_service::E::scalarTypeProbe(entity).getVersion().tryEval();
}
inline auto encodePresentation(::teaql::UserContext& user_context, const ::scalar_type_conformance_service::ScalarTypeProbe& entity) {
    return user_context.encode_entity_json(entity, ::scalar_type_conformance_service::generatedJsonFieldNamingProfile());
}
inline auto decodePresentation(::teaql::UserContext& user_context, std::string_view payload) {
    return user_context.decode_entity_json<::scalar_type_conformance_service::ScalarTypeProbe>(payload, ::scalar_type_conformance_service::generatedJsonFieldNamingProfile());
}
}
```

Returned entities, lists, references and scalar wrappers borrow their allocation Context; they do not extend its lifetime. Consume/destroy them before close or make an explicit destination copy. For update/delete, the explicit managed editable copy preserves loaded state and original version; it is not JSON hydration or graph composition. Never use a minimal or reduced scalar projection for a save target.

Keep filters identical across rows/count/facets/aggregates. Page bounds here are example application policy, not runtime limits; preserve trusted runtime materialization limits and never accept a client hard-limit override. Streams retain delivered allocations until Context close and support scalar rows without relation/aggregate enhancement. E reads issue no implicit SQL: preload every accessed field/relation, preserve loaded NULL and let NotLoaded remain a coding error. Do not retry an after-commit audit-delivery error as a rolled-back transaction.

## Current expression and JSON contracts

Expression methods: `tryEval()`, `eval()`, `unwrap()`, `isNull()`, `isNotNull()`, `orIfNull(fallback)`, `orElseIfNull(callback)` and `orDefaultIfNull()`. List expressions add `size()`, `first()` and `get(index)`. `first()` and `get(0)` retain their actual native call metadata; size is an operation. NotLoaded is never a NULL fallback.
Default NULL fallback is available only for scalar payloads with a default value. Strong Business ID payloads have no public default: use a typed `orIfNull(fallback)` or `orElseIfNull(callback)` instead. Missing-load errors never invoke a fallback.
Structured E evaluation: `tryEval()` returns a Context-bound result with `isOk()`, `isErr()`, `value()` and `error()`. Actual NULL is an empty optional success. For NotLoaded, `result.error().to_wire(user_context.memory_resource())` retains the canonical failure and attempted locations, model naming profile, native expression and preload location. No Q method names are guessed. Throwing terminals use `ExpressionLogicError`; `error.diagnostic()` exposes that same structured diagnostic. The expression contains placeholder roots and method metadata, not entity IDs or fallback values. Explicit destination copying is required before closing the source Context.
Expression composition: `map(callback)`, `andThen(node, callback)` and owning scalar `copyTo(user_context)`. Entity/list bindings are checked borrows; temporary entity entries are rejected. Scalar access is an eager snapshot. All Q/E wrappers expire with their scope; Global diagnostics must outlive surviving wrappers.

Model JSON: all four module assembly variants install the Context-owned strict codec from `generatedEntityJsonModel(user_context)`. Use `user_context.encode_entity_json(entity, generatedJsonFieldNamingProfile())` and `user_context.decode_entity_json<Model>(payload, generatedJsonFieldNamingProfile())`. These runtime methods return a Result with either the typed value or a structured entity_json::Error. Omitted fields stay NotLoaded, NULL remains explicit, and loaded empty collections remain empty. Decoded client data does not authorize Save or replace authoritative loading. No codec operation performs implicit SQL.
Batch model JSON: `generatedEntityJsonModel(user_context).deserialize_many<Model>(user_context, payload, generatedJsonFieldNamingProfile())` delegates an entity array to the shared runtime codec and returns a Result containing a Context-owned vector of typed models. Array order is retained; omitted fields, NULL and nested relations keep the same rules as single-entity decoding. A failure returns the structured error for the array operation, including its indexed location where supplied by the runtime. Decoding is not a persistence operation. Copy any retained data into its destination Context explicitly.
Wire metadata: `generatedWireFieldMappings(user_context)` returns Context-owned maps of complete predefined fields, including inherited fields, from canonical identity to the model's JSON spelling. It does not rename relations to FK storage keys. `generatedWireFieldAliases(user_context)` is the separately defined empty legacy-alias map. Copy explicitly to retain data beyond Context close.

The diagnostic to_wire(memory) result is a WireNotLoadedDiagnostic record; instance_path is its JSON Pointer string. Keep the record in its owning Context. JSON output uses strings for Long, ID, version and exact Decimal. Long/ID/version input also accepts JavaScript-safe integer numbers (absolute value at most 9007199254740991; IDs are nonnegative). Full-width integer input requires a decimal string; unsafe numeric input is rejected. Integer is a bounded i32 number and Float/Double values must be finite. Date, Time and DateTime retain their distinct semantic types. Use the same naming profile for encode and decode. Unknown fields, duplicate aliases, invalid scalars and private runtime state fail with structured value-free errors. These codecs do not authorize editing or Save.
Native JSON runtime type hints use the exact reserved key `_type_`, not `Type`. Use the generated native identity constant `ScalarTypeProbe::ENTITY_NAME` for this view, or the declared direct child's corresponding constant; do not use the canonical KSML snake_case name. A parent view stays its declared C++ type, and the hint changes neither repository nor mutation authority. Unknown or deeper-than-direct identities fail. JSON presentation retains an admitted hint.

Use the [query action](query.md) and its field links to discover the exact preload API.
