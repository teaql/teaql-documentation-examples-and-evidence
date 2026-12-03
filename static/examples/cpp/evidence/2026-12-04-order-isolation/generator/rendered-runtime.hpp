#include <order_workflow_service.hpp>
#if !defined(TEAQL_USE_MODULES)
#include <teaql/runtime/event.hpp>
#include <teaql/runtime/logging.hpp>
#include <teaql/runtime/telemetry.hpp>
#endif
#include <array>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <variant>
#include <span>
#include <utility>
namespace order_workflow_service::assist_runtime {
class TrustedRequestPolicy final : public ::teaql::RequestPolicy {
public:
    using allocator_type = ::teaql::Allocator;
    TrustedRequestPolicy(std::allocator_arg_t, ::teaql::Allocator) {}
};
class AppAuditSink final : public ::teaql::SafeAuditEventSink {
public:
    using allocator_type = ::teaql::Allocator;
    mutable ::teaql::Vector<::teaql::SafeAuditEvent> events;
    AppAuditSink(std::allocator_arg_t, ::teaql::Allocator allocator) : events(allocator.resource()) {}
    ::teaql::RuntimeHookResult on_safe_event(::teaql::Memory memory, const ::teaql::UserContext&,
                                            const ::teaql::SafeAuditEvent& event) const override {
        events.emplace_back(event);
        return ::teaql::RuntimeHookResult::ok(memory, {});
    }
};
inline ::teaql::Ref<AppAuditSink> configuredRuntime(
    ::teaql::UserContext& user_context, std::string_view filename) {
    ::order_workflow_service::configureRuntime(user_context, filename);
    auto& policy = user_context.make<TrustedRequestPolicy>();
    user_context.set_request_policy(user_context, policy);
    auto& telemetry = user_context.make<::teaql::NoopRuntimeTelemetry>();
    user_context.set_runtime_telemetry(user_context, telemetry);
    auto sink = user_context.make_ref<AppAuditSink>();
    user_context.set_custom_event_sink(user_context, user_context.get(sink));
    auto tenant = user_context.make_ref<::teaql::String>("system");
    user_context.insert_named_resource("trusted_tenant", tenant);
    return sink;
}
inline void readiness(::teaql::UserContext& user_context) {
    if (!user_context.get_named_resource<::teaql::String>("trusted_tenant")) {
        throw std::logic_error("missing trusted tenant");
    }
    ::order_workflow_service::require_value(user_context.ensure_schema().wait());
}
inline bool governanceKey(std::string_view key) {
    constexpr std::array<std::string_view, 6> names{
        "tenant", "provider", "requestPolicy", "auditSink", "hardLimit", "continuousPage"};
    for (auto name : names) {
        if (key.size() != name.size()) {
            continue;
        }
        bool equal = true;
        for (std::size_t index = 0; index != name.size(); ++index) {
            auto lower = [](char value) {
                return value >= 'A' && value <= 'Z' ? static_cast<char>(value + ('a' - 'A')) : value;
            };
            equal = equal && lower(key[index]) == lower(name[index]);
        }
        if (equal) {
            return true;
        }
    }
    return false;
}
inline void rejectGovernanceOverride(const ::teaql::Json& input) {
    if (const auto* object = std::get_if<::teaql::Json::Object>(&input.data)) {
        for (const auto& [key, value] : *object) {
            if (governanceKey(key)) {
                throw std::invalid_argument("forbidden governance override: " + std::string(key));
            }
            rejectGovernanceOverride(value);
        }
    } else if (const auto* array = std::get_if<::teaql::Json::Array>(&input.data)) {
        for (const auto& value : *array) {
            rejectGovernanceOverride(value);
        }
    }
}
// Trusted server assembly only, after configureRuntime and exact-one
// authorized root resolution. Never populate these values from a DTO.
inline void bindTrustedIdentity(::teaql::UserContext& user_context,
                                std::string_view actor,
                                std::string_view root_entity,
                                std::uint64_t authorized_root_id) {
    user_context.set_user_identifier(actor);
    user_context.with_active_root(root_entity, authorized_root_id);
}
inline void checkTrustedIdentity(const ::teaql::UserContext& user_context,
                                 std::string_view actor,
                                 std::string_view root_entity,
                                 std::uint64_t authorized_root_id) {
    auto root = user_context.require_active_root(root_entity);
    if (user_context.user_identifier() != std::optional<std::string_view>(actor) ||
        !root || root.value().get().id != authorized_root_id) {
        throw std::logic_error("trusted native identity mismatch");
    }
}

using CheckerObservation = ::teaql::ContextFunction<void(std::string_view)>;
class ObservedChecker final : public ::teaql::Checker {
public:
    using allocator_type = ::teaql::Allocator;
    ObservedChecker(std::allocator_arg_t, ::teaql::Allocator allocator,
                    const ::teaql::CheckerBorrow& inner, const CheckerObservation& observation)
        : inner_(std::allocator_arg, allocator, inner),
          observation_(std::allocator_arg, allocator, observation) {}
    std::string_view entity() const override {
        return inner_.get().entity();
    }
    std::span<const std::string_view> managed_context_fields() const override {
        return inner_.get().managed_context_fields();
    }
    std::span<const std::string_view> custom_context_fields() const override {
        return inner_.get().custom_context_fields();
    }
    void check_and_fix(const ::teaql::UserContext& user_context, ::teaql::EntityValues& values,
                       const ::teaql::ObjectLocation& location, ::teaql::CheckResults& results) const override {
        observation_(entity());
        inner_.get().check_and_fix(user_context, values, location, results);
    }
    void check_and_fix_for_mutation(const ::teaql::UserContext& user_context,
                                   ::teaql::EntityValues& values, const ::teaql::ObjectLocation& location,
                                   ::teaql::CheckResults& results, bool changed) const override {
        observation_(entity());
        inner_.get().check_and_fix_for_mutation(user_context, values, location, results, changed);
    }
    void required(const ::teaql::EntityValues& values, std::string_view field,
                  const ::teaql::ObjectLocation& location, ::teaql::CheckResults& results) const override {
        inner_.get().required(values, field, location, results);
    }
    void min_string_length(const ::teaql::EntityValues& values, std::string_view field, std::size_t length,
                           const ::teaql::ObjectLocation& location, ::teaql::CheckResults& results) const override {
        inner_.get().min_string_length(values, field, length, location, results);
    }
    void max_string_length(const ::teaql::EntityValues& values, std::string_view field, std::size_t length,
                           const ::teaql::ObjectLocation& location, ::teaql::CheckResults& results) const override {
        inner_.get().max_string_length(values, field, length, location, results);
    }
private:
    ::teaql::CheckerBorrow inner_;
    CheckerObservation observation_;
};
inline ::teaql::Ref<::teaql::InMemoryCheckerRegistry> installGeneratedCheckerObservation(
    ::teaql::UserContext& user_context, const CheckerObservation& observation) {
    auto& generated = ::order_workflow_service::checkerRegistry(user_context);
    auto observed = user_context.make_ref<::teaql::InMemoryCheckerRegistry>();
    for (const auto* descriptor : user_context.all_entities()) {
        auto checker = generated.checker(user_context.memory_resource(), descriptor->name);
        if (checker) {
            auto& wrapper = user_context.make<ObservedChecker>(*checker, observation);
            user_context.get(observed).register_checker(user_context, wrapper);
        }
    }
    user_context.set_checker_registry(observed);
    return observed;
}
inline ::teaql::Ref<::order_workflow_service::ServiceRuntimeExecutor> installQueryMetadataObservation(
    ::teaql::UserContext& user_context,
    ::order_workflow_service::ServiceRuntimeExecutor::QueryMetadataObserver observation) {
    using Executor = ::order_workflow_service::ServiceRuntimeExecutor;
    auto original = user_context.require_resource<Executor>();
    auto& executor = ::order_workflow_service::require_value(original).get();
    auto configured = user_context.make_ref<Executor>(
        executor.with_query_metadata_observer(std::move(observation)));
    user_context.register_executor(configured);
    return configured;
}
}
