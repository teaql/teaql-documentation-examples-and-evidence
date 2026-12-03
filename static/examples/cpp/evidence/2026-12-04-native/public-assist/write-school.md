model input: .alignment/cache/native-runner/school/models/
using https://api.teaql.io/latest/cpp-assist-write/school
# Write Assist for `school`

Apply domain changes to the modeled fields, give each save a business reason and persist the audited root through the same UserContext.

## Update

Canonical model: `school`; C++ type: `School`.

Use this action only after trusted Context/runtime and schema initialization. Choose writable fields from the [model/field index](../../ASSIST.md). The example changes the modeled `name` field. Do not mass-assign request JSON or accept runtime capabilities from input. Modeled roots/constants use governed startup reconciliation; these examples do not replace bootstrap.

The following is complete C++ source. It uses the generated require_value helper to report Result errors as exceptions; inspect the original Result first when typed error handling is needed.

```cpp
#include <school_management_service.hpp>
#include <cstdint>
#include <functional>
#include <optional>
#include <stdexcept>
#include <string_view>
#include <utility>

namespace school_management_service::assist_workflows::school {
inline std::optional<std::reference_wrapper<const School>> changeName(
    ::teaql::UserContext& user_context, std::uint64_t id, std::string_view new_value) {
    auto Q = user_context.queries<query_factory>();
    auto request = Q.schools()
        .selectSelfFields()
        .withIdIs(id)
        .comment("what: load the school with its current version")
        .purpose("why: apply a requested change to its name");
    const auto& existing = require_value(request.executeForOne(user_context).wait());
    if (!existing) {
        return std::nullopt;
    }

    auto& entity = user_context.make<School>(*existing);
    entity.updateName(new_value);
    const auto& saved = require_value(AuditedSaveExt<School>::save(
        std::move(entity).audit_as("Apply the requested school name change"),
        user_context).wait());
    return std::cref(saved);
}

template<::teaql::LedgerEntity Child>
inline void includeChildForUpdate(::school_management_service::School& parent, const Child& child) {
    ::school_management_service::require_value(parent.includePendingMutationsFrom(child));
}
}
```

Returned entities, lists, references and scalar wrappers borrow their allocation Context; they do not extend its lifetime. Consume/destroy them before close or make an explicit destination copy. For update/delete, the explicit managed editable copy preserves loaded state and original version; it is not JSON hydration or graph composition. Never use a minimal or reduced scalar projection for a save target.

Do not retry an after-commit audit-delivery error as a rolled-back transaction.

### Explicit graph composition

Prepare the child with its own Write guide and set its modeled parent-reference ID using field Assist before calling the composition helper above. Load an existing parent with complete scalar state. The helper checks the Result from includePendingMutationsFrom; it copies pending intent into the parent and performs no query, Fix, Save or SQL. Save only the audited root. It retains the source child's ledger; if the child changes again, include its final intent again before saving or retrying the root.

For an additional child-local reason, consume its validated audit wrapper with `std::move(child).audit_as(reason).into_entity()` before composition. This existing runtime operation applies the reason without a separate Save or fabricated trace nodes. A child without a local reason inherits the root reason. Never join unrelated operations implicitly through Context or infer ancestry from the order of include calls.

Pending-only composition does not initialize a joined child's required Context fields or automatically run every joined child Checker. Follow the trusted participant preparation and validation boundary in the [model index](../../ASSIST.md). Cross-domain composition explicitly copies into the parent's Context; it does not rebind the source or extend either Context lifetime.

## Save multiple changes in one transaction

Prepare two distinct, editable business roots in this UserContext. For example, prepare two school changes that must be saved together. Pass them to `saveTogether`, which consumes their audited values. Each save uses `scope.save_audited(...)`. If the first save fails, the second is skipped. If the second fails, its error reaches the transaction boundary and the first save rolls back.

```cpp
#include <school_management_service.hpp>
#include <teaql/runtime/transaction.hpp>
#include <utility>

namespace school_management_service::assist_workflows::school {
inline const ::teaql::Result<School, ::teaql::RuntimeError>& saveTogether(
    ::teaql::UserContext& user_context, School& first, School& second) {
    using SaveResult = ::teaql::Result<School, ::teaql::RuntimeError>;
    using Scope = ::teaql::TransactionScope<ServiceRuntimeExecutor>;
    return user_context.execute_in_transaction<ServiceRuntimeExecutor, School>(
        [&](const Scope& scope) -> ::teaql::AsyncOperation<SaveResult>& {
            auto& first_save = scope.save_audited(
                std::move(first).audit_as("Apply the first school change"));
            if (!first_save.wait()) {
                return first_save;
            }
            return scope.save_audited(
                std::move(second).audit_as("Apply the second school change"));
        }).wait();
}
}
```

Read the returned Result before reporting success. An `AuditAfterCommit` error means the writes committed and audit delivery failed. See the [model index](../../ASSIST.md) for operations that must join the same transaction.

## Create

Canonical model: `school`; C++ type: `School`.

Use this action only after trusted Context/runtime and schema initialization. Choose writable fields from the [model/field index](../../ASSIST.md). The initialize/change callback accepts the typed model; implement the operation's explicit writable-field allow-list there. Do not mass-assign request JSON or accept runtime capabilities from input. Modeled roots/constants use governed startup reconciliation; these examples do not replace bootstrap.

The following is complete C++ source. It uses the generated require_value helper to report Result errors as exceptions; inspect the original Result first when typed error handling is needed.

```cpp
#include <school_management_service.hpp>
#include <cstdint>
#include <functional>
#include <optional>
#include <stdexcept>
#include <utility>

namespace school_management_service::assist_workflows::school {
template<class Initialize>
inline const ::school_management_service::School& create(::teaql::UserContext& user_context, Initialize&& initialize) {
    auto Q = user_context.queries<::school_management_service::query_factory>();
    auto& entity = Q.schools()
        .comment("what: initialize a business entity")
        .purpose("why: prepare an authorized creation")
        .newEntity(user_context);
    std::invoke(initialize, entity);
    return ::school_management_service::require_value(::school_management_service::AuditedSaveExt<::school_management_service::School>::save(
        std::move(entity).audit_as("business reason: create the authorized entity"), user_context).wait());
}

template<::teaql::LedgerEntity Child>
inline void includeChildForCreation(::school_management_service::School& parent, const Child& child) {
    ::school_management_service::require_value(parent.includePendingMutationsFrom(child));
}
}
```

Returned entities, lists, references and scalar wrappers borrow their allocation Context; they do not extend its lifetime. Consume/destroy them before close or make an explicit destination copy. For update/delete, the explicit managed editable copy preserves loaded state and original version; it is not JSON hydration or graph composition. Never use a minimal or reduced scalar projection for a save target.

Do not retry an after-commit audit-delivery error as a rolled-back transaction.

### Explicit graph composition

Prepare the child with its own Write guide and set its modeled parent-reference ID using field Assist before calling the composition helper above. Load an existing parent with complete scalar state. The helper checks the Result from includePendingMutationsFrom; it copies pending intent into the parent and performs no query, Fix, Save or SQL. Save only the audited root. It retains the source child's ledger; if the child changes again, include its final intent again before saving or retrying the root.

For an additional child-local reason, consume its validated audit wrapper with `std::move(child).audit_as(reason).into_entity()` before composition. This existing runtime operation applies the reason without a separate Save or fabricated trace nodes. A child without a local reason inherits the root reason. Never join unrelated operations implicitly through Context or infer ancestry from the order of include calls.

Pending-only composition does not initialize a joined child's required Context fields or automatically run every joined child Checker. Follow the trusted participant preparation and validation boundary in the [model index](../../ASSIST.md). Cross-domain composition explicitly copies into the parent's Context; it does not rebind the source or extend either Context lifetime.

## Soft delete and recovery

Canonical model: `school`; C++ type: `School`.

Use this action only after trusted Context/runtime and schema initialization. Choose writable fields from the [model/field index](../../ASSIST.md). The initialize/change callback accepts the typed model; implement the operation's explicit writable-field allow-list there. Do not mass-assign request JSON or accept runtime capabilities from input. Modeled roots/constants use governed startup reconciliation; these examples do not replace bootstrap.

The following is complete C++ source. It uses the generated require_value helper to report Result errors as exceptions; inspect the original Result first when typed error handling is needed.

```cpp
#include <school_management_service.hpp>
#include <cstdint>
#include <functional>
#include <optional>
#include <stdexcept>
#include <utility>

namespace school_management_service::assist_workflows::school {
inline bool erase(::teaql::UserContext& user_context, std::uint64_t id) {
    auto Q = user_context.queries<::school_management_service::query_factory>();
    const auto& existing = ::school_management_service::require_value(Q.schools().selectSelfFields().withIdIs(id)
        .comment("what: load the current entity for soft deletion")
        .purpose("why: retain its original optimistic version")
        .executeForOne(user_context).wait());
    if (!existing) {
        return false;
    }
    auto& entity = user_context.make<::school_management_service::School>(*existing);
    entity.markForDeletion();
    ::school_management_service::require_value(::school_management_service::AuditedSaveExt<::school_management_service::School>::save(
        std::move(entity).audit_as("business reason: soft delete the authorized entity"), user_context).wait());
    return true;
}

inline bool recover(::teaql::UserContext& user_context, std::uint64_t id) {
    auto Q = user_context.queries<::school_management_service::query_factory>();
    const auto& existing = ::school_management_service::require_value(Q.schools().selectSelfFields().withIdIs(id)
        .deletedRowsOnly().limit(1)
        .comment("what: load the complete tombstone for recovery")
        .purpose("why: retain its original negative version for an authorized recovery")
        .executeForOne(user_context).wait());
    if (!existing) {
        return false;
    }
    auto& entity = user_context.make<::school_management_service::School>(*existing);
    entity.markToRecover();
    ::school_management_service::require_value(::school_management_service::AuditedSaveExt<::school_management_service::School>::save(
        std::move(entity).audit_as("business reason: recover the authorized entity"), user_context).wait());
    return true;
}
}
```

Returned entities, lists, references and scalar wrappers borrow their allocation Context; they do not extend its lifetime. Consume/destroy them before close or make an explicit destination copy. For update/delete, the explicit managed editable copy preserves loaded state and original version; it is not JSON hydration or graph composition. Never use a minimal or reduced scalar projection for a save target.

Do not retry an after-commit audit-delivery error as a rolled-back transaction.

### Recovery and lifecycle checks

The complete recover function queries only tombstones and returns false for a missing or live row. markToRecover records intent; the ordinary audited Save owns admission, Policy, persistence and audit. Optional modeled field changes can accompany recovery; a dummy edit is not required. Preserve the negative original version and load all scalar fields. Stale or incomplete targets fail rather than silently becoming updates. Joined recovery uses the same root version and transaction as inherited field changes. Check normal and deleted-only visibility, stale copies, rollback and audit lineage. A separate related participant must be included explicitly in its intended root graph; see [Update](#update) in this guide.

## Write fields for this model

Use these generated methods to assign the fields the operation allows. Request `cpp-assist-query/school.<field>` for field-level help.

| Model field | Write API or owner |
| --- | --- |
| [`id`](fields/id.md) | Managed by the generated runtime. |
| [`platform`](fields/platform.md) | `updatePlatformId(const std::uint64_t&)`, `updatePlatform(const Platform&)` |
| [`school_type`](fields/school_type.md) | Use the modeled candidate methods. `updateSchoolTypeToPrimary()`, `updateSchoolTypeToSecondary()` |
| [`name`](fields/name.md) | `updateName(std::string_view)` |
| [`address`](fields/address.md) | `updateAddress(std::string_view)` |
| [`established_date`](fields/established_date.md) | `updateEstablishedDate(const Date&)` |
| [`student_capacity`](fields/student_capacity.md) | `updateStudentCapacity(const std::int64_t&)` |
| [`active`](fields/active.md) | `updateActive(const bool&)` |
| [`create_time`](fields/create_time.md) | Managed by the generated runtime. |
| [`update_time`](fields/update_time.md) | Managed by the generated runtime. |
| [`version`](fields/version.md) | Managed by the generated runtime. |
