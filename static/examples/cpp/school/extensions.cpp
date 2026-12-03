#include <school_management_service.hpp>
#include <teaql/runtime/behavior.hpp>
#include <teaql/runtime/checker.hpp>
#include <teaql/runtime/event.hpp>
#include <teaql/runtime/module.hpp>
#include <algorithm>
#include <concepts>
#include <iostream>
#include <stdexcept>
#include <string>
#include <string_view>
#include <type_traits>

namespace domain = school_management_service;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

template <class Error>
const teaql::RuntimeError* runtimeErrorOf(const Error& error) {
    if constexpr (std::same_as<Error, teaql::RuntimeError>) {
        return &error;
    } else {
        if constexpr (requires {
                          error.runtime_error();
                          Error::Kind::Runtime;
                      }) {
            if (error.kind() == Error::Kind::Runtime) {
                if constexpr (std::is_pointer_v<
                                  std::remove_cvref_t<decltype(error.runtime_error())>>) {
                    return error.runtime_error();
                } else {
                    return &error.runtime_error();
                }
            }
        }
        if constexpr (requires {
                          error.executor_error();
                          Error::Kind::Executor;
                      }) {
            if (error.kind() == Error::Kind::Executor) {
                return runtimeErrorOf(error.executor_error());
            }
        }
        return nullptr;
    }
}

struct Probe {
    using allocator_type = teaql::Allocator;
    teaql::String sequence;
    std::size_t fixes = 0, checks = 0, inserts = 0, selects = 0, audits = 0;

    Probe(std::allocator_arg_t, teaql::Allocator allocator) : sequence(allocator.resource()) {}
};

class NameRules final : public domain::SchoolCheckerLogic {
public:
    using allocator_type = teaql::Allocator;
    Probe& probe;

    NameRules(std::allocator_arg_t, teaql::Allocator allocator, Probe& probe)
        : domain::SchoolCheckerLogic(std::allocator_arg, allocator), probe(probe) {}

    void fixSchool(const teaql::UserContext& user_context,
                   domain::School& entity,
                   teaql::CheckObjectStatus,
                   const teaql::ObjectLocation&,
                   teaql::CheckResults&) const override {
        ++probe.fixes;
        probe.sequence += "fix>";
        teaql::String name(domain::E::school(entity).getName().unwrap(),
                           user_context.memory_resource());
        auto value = std::string_view(name);
        while (!value.empty() && value.front() == ' ') {
            value.remove_prefix(1);
        }
        while (!value.empty() && value.back() == ' ') {
            value.remove_suffix(1);
        }
        entity.updateName(value);
    }

    void checkSchool(const teaql::UserContext& user_context,
                     const domain::School& entity,
                     teaql::CheckObjectStatus,
                     const teaql::ObjectLocation& location,
                     teaql::CheckResults& results) const override {
        ++probe.checks;
        probe.sequence += "check>";
        teaql::String name(domain::E::school(entity).getName().unwrap(),
                           user_context.memory_resource());
        minStringLength(name, "name", 1, location, results);
    }
};

class SchoolHooks final : public domain::SchoolBehavior {
public:
    using allocator_type = teaql::Allocator;
    Probe& probe;

    SchoolHooks(std::allocator_arg_t, teaql::Allocator allocator, Probe& probe)
        : domain::SchoolBehavior(std::allocator_arg, allocator), probe(probe) {}

    teaql::RuntimeHookResult before_select(teaql::Memory memory,
                                           const teaql::UserContext&,
                                           teaql::SelectQuery&) const override {
        ++probe.selects;
        probe.sequence += "select>";
        return teaql::RuntimeHookResult::ok(memory, {});
    }

    teaql::RuntimeHookResult before_insert(teaql::Memory memory,
                                           const teaql::UserContext&,
                                           teaql::InsertCommand&) const override {
        ++probe.inserts;
        probe.sequence += "insert>";
        return teaql::RuntimeHookResult::ok(memory, {});
    }
};

class SelectionPolicy final : public teaql::RequestPolicy {
public:
    using allocator_type = teaql::Allocator;
    bool deny = false;
    mutable std::size_t denials = 0;

    SelectionPolicy(std::allocator_arg_t, teaql::Allocator) {}

    teaql::RuntimeHookResult enforce_select(teaql::Memory memory,
                                            const teaql::UserContext&,
                                            teaql::SelectQuery&) const override {
        if (deny) {
            ++denials;
            return teaql::RuntimeHookResult::err(
                memory, teaql::RuntimeError::policy(memory, "Synthetic trusted read denial"));
        }
        return teaql::RuntimeHookResult::ok(memory, {});
    }
};

class AuditObserver final : public teaql::SafeAuditEventSink {
public:
    using allocator_type = teaql::Allocator;
    Probe& probe;

    AuditObserver(std::allocator_arg_t, teaql::Allocator, Probe& probe) : probe(probe) {}

    teaql::RuntimeHookResult on_safe_event(teaql::Memory memory,
                                           const teaql::UserContext&,
                                           const teaql::SafeAuditEvent& event) const override {
        if (event.entity == "School") {
            ++probe.audits;
            probe.sequence += "audit>";
        }
        return teaql::RuntimeHookResult::ok(memory, {});
    }
};

domain::School& prepare(teaql::UserContext& user_context, std::string_view name) {
    auto Q = user_context.queries<domain::query_factory>();
    auto& entity = Q.schools()
                       .comment("Prepare one synthetic extension fixture")
                       .purpose("Verify model Fix and Check before a real audited Save")
                       .newEntity(user_context);
    entity.updatePlatformId(1);
    entity.updateSchoolTypeToPrimary();
    entity.updateName(name);
    entity.updateAddress("12 Extension Road, Springfield");
    entity.updateEstablishedDate(teaql::Date::parse("1995-09-01").value());
    entity.updateStudentCapacity(800);
    entity.updateActive(true);
    return entity;
}

int main(int argc, char** argv) {
    try {
        if (argc != 2) {
            throw std::invalid_argument("usage: teaql_school_extensions DATABASE_PATH");
        }
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::configureRuntime(user_context, argv[1]);
        auto& probe = user_context.make<Probe>();
        auto& logic = user_context.make<NameRules>(probe);
        auto& checker = user_context.make<domain::SchoolChecker>(logic);
        auto& adapter =
            user_context.make<teaql::TypedEntityChecker<domain::School, domain::SchoolChecker>>(
                user_context, checker);
        auto& behavior = user_context.make<SchoolHooks>(probe);
        auto& module = domain::moduleWithBehaviorsAndCheckers(user_context);
        module.checker(user_context, adapter);
        module.entity_with_behavior<domain::School>(user_context, behavior);
        user_context.with_module(module);
        for (const auto* descriptor : user_context.all_entities()) {
            check(user_context.has_checker(descriptor->name),
                  "module preserves a Checker for each modeled entity");
        }
        auto& policy = user_context.make<SelectionPolicy>();
        user_context.set_request_policy(user_context, policy);
        auto& audit = user_context.make<AuditObserver>(probe);
        user_context.set_custom_event_sink(user_context, audit);
        domain::require_value(user_context.ensure_schema().wait());
        probe.audits = 0;
        probe.sequence.clear();
        auto Q = user_context.queries<domain::query_factory>();
        const auto& empty =
            domain::require_value(Q.schools()
                                      .limit(1)
                                      .comment("Inspect the clean extension fixture database")
                                      .purpose("Prevent duplicate application fixtures")
                                      .executeForList(user_context)
                                      .wait());
        check(empty.len() == 0, "clean extension database");
        auto& school = prepare(user_context, "   Fixed Fixture School   ");
        const auto& saved = domain::require_value(
            domain::AuditedSaveExt<domain::School>::save(
                std::move(school).audit_as("Create a School through custom Fix and Check"),
                user_context)
                .wait());
        check(domain::E::school(saved).getName().unwrap() == "Fixed Fixture School",
              "custom Fix normalizes the stored School name");
        std::cout << "HOOK_COUNTS fix=" << probe.fixes << " check=" << probe.checks
                  << " insert=" << probe.inserts << " audit=" << probe.audits << '\n';
        check(probe.fixes > 0 && probe.checks > 0 && probe.audits == 1,
              "Fix, Check and application audit execute in the Save path");
        check(probe.selects > 0, "Behavior before_select executes through the native Q path");
        check(probe.inserts == 0,
              "audited ledger batch does not invoke the legacy before_insert hook");
        check(probe.sequence.find("fix>check>") != teaql::String::npos &&
                  probe.sequence.find("check>") < probe.sequence.find("audit>"),
              "Fix precedes read-only Check and validation precedes post-commit audit");
        std::cout << "HOOK_SEQUENCE " << probe.sequence << '\n';
        auto& invalid = prepare(user_context, std::string(120, 'X'));
        const auto& rejected =
            domain::AuditedSaveExt<domain::School>::save(
                std::move(invalid).audit_as("Verify generated name bounds remain active"),
                user_context)
                .wait();
        check(!rejected && rejected.error().kind() == teaql::RuntimeError::Kind::Check,
              "custom logic preserves generated field validation");
        check(probe.inserts == 0 && probe.audits == 1,
              "failed Check performs no provider insert or application audit");
        auto& blank = prepare(user_context, "   ");
        const auto& blank_result =
            domain::AuditedSaveExt<domain::School>::save(
                std::move(blank).audit_as("Reject a short name emptied by custom Fix"),
                user_context)
                .wait();
        check(!blank_result && blank_result.error().kind() == teaql::RuntimeError::Kind::Check,
              "application Check rejects a finalized blank name after Context-owned trimming");
        check(probe.audits == 1, "failed finalized-name validation emits no business audit");
        const auto& findings = blank_result.error().check_results();
        check(std::any_of(findings.begin(),
                          findings.end(),
                          [](const auto& finding) {
                              return finding.rule == teaql::CheckRule::MinStringLength;
                          }),
              "application Check retains a structured minimum-length finding");
        for (const auto& finding : findings) {
            std::cout << "CHECK_RULE " << teaql::wire_id(finding.rule) << '\n';
        }

        user_context.set_sql_log_options(teaql::SqlLogOptions::all());
        user_context.clear_sql_logs();
        policy.deny = true;
        const auto& forbidden =
            Q.schools()
                .limit(2)
                .comment("Attempt a read under an explicit trusted deny policy")
                .purpose("Verify a policy error is distinguishable from an empty result")
                .executeForList(user_context)
                .wait();
        const teaql::RuntimeError* policy_error = nullptr;
        if (!forbidden) {
            std::cout << "QUERY_ERROR "
                      << forbidden.error().to_string(user_context.memory_resource()) << '\n';
            policy_error = runtimeErrorOf(forbidden.error());
        }
        check(!forbidden && policy_error &&
                  policy_error->kind() == teaql::RuntimeError::Kind::Graph &&
                  policy_error->message() ==
                      "request policy error: Synthetic trusted read denial" &&
                  policy.denials == 1,
              "generated Q preserves the published Graph envelope and exact policy denial");
        check(user_context.sql_logs().empty(), "policy rejection happens before SQL execution");
        policy.deny = false;
        const auto& rows = domain::require_value(
            Q.schools()
                .limit(2)
                .comment("Inspect persistence after rejected validation and policy")
                .purpose("Verify exactly one valid extension fixture remains")
                .executeForList(user_context)
                .wait());
        check(rows.len() == 1, "rejected operations leave exactly one stored School");
        std::cout << "SCHOOL_CPP_EXTENSIONS_OK\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_EXTENSIONS_FAILED " << error.what() << '\n';
        return 1;
    }
}
