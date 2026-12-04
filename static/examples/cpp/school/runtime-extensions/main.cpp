#include <school_management_service.hpp>
#include <teaql/provider_sqlite/id.hpp>
#include <teaql/runtime/business_clock.hpp>
#include <teaql/runtime/context_fix.hpp>
#include <teaql/runtime/mutation_policy.hpp>
#include <array>
#include <cstdint>
#include <iostream>
#include <limits>
#include <optional>
#include <span>
#include <stdexcept>
#include <string>
#include <string_view>

namespace domain = school_management_service;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

struct Probe {
    using allocator_type = teaql::Allocator;
    teaql::String address;
    mutable std::size_t ids = 0, floors = 0, resolves = 0, addresses = 0, fixes = 0, metadata = 0;
    mutable teaql::CheckObjectStatus status = teaql::CheckObjectStatus::Unknown;

    explicit Probe(std::allocator_arg_t, teaql::Allocator allocator)
        : address("Prepared Extension Road, Springfield", allocator.resource()) {}
};

class ObservedIds final : public teaql::InternalIdGenerator {
public:
    using allocator_type = teaql::Allocator;
    enum class Mode { Delegate, Zero, Overflow, Failure };
    Mode mode = Mode::Delegate;

    ObservedIds(std::allocator_arg_t,
                teaql::Allocator,
                teaql::SqliteIdSpaceGenerator& inner,
                Probe& probe)
        : inner_(inner), probe_(probe) {}

    teaql::Result<std::uint64_t, teaql::RuntimeError>
    generate_id(teaql::Memory memory, std::string_view entity) const override {
        ++probe_.ids;
        using Result = teaql::Result<std::uint64_t, teaql::RuntimeError>;
        if (mode == Mode::Failure) {
            return Result::err(memory,
                               teaql::RuntimeError::id_generation(memory, "Synthetic ID refusal"));
        }
        const auto controlled = mode == Mode::Zero ? 0 : std::numeric_limits<std::uint64_t>::max();
        if (mode != Mode::Delegate) {
            if (controlled > static_cast<std::uint64_t>(std::numeric_limits<std::int64_t>::max())) {
                return Result::err(memory,
                                   teaql::RuntimeError::id_generation(
                                       memory, "ID outside signed persistence range"));
            }
            return Result::ok(memory, controlled);
        }
        return inner_.generate_id(memory, entity);
    }

protected:
    teaql::Result<std::monostate, teaql::RuntimeError> do_ensure_floor(
        teaql::Memory memory, std::string_view entity, std::uint64_t floor) const override {
        ++probe_.floors;
        return static_cast<const teaql::InternalIdGenerator&>(inner_).ensure_floor(
            memory, entity, floor);
    }

private:
    teaql::SqliteIdSpaceGenerator& inner_;
    Probe& probe_;
};

class PreparedAddress final : public teaql::ContextFixResolver {
public:
    using allocator_type = teaql::Allocator;
    enum class Mode { Prepared, WrongType, Failure, Throws };
    Mode mode = Mode::Prepared;

    PreparedAddress(std::allocator_arg_t, teaql::Allocator, Probe& probe) : probe_(probe) {}

    teaql::Result<teaql::Value, teaql::ContextFixError>
    resolve(const teaql::UserContext& user_context,
            const teaql::ContextFixInput& input) const override {
        ++probe_.resolves;
        probe_.status = input.status;
        const auto memory = user_context.memory_resource();
        using Result = teaql::Result<teaql::Value, teaql::ContextFixError>;
        check(user_context.user_identifier().value_or("") == "runtime-extension-reader",
              "resolver receives actual native actor");
        if (input.function == "now") {
            return Result::ok(memory, teaql::Value(memory, input.now.as_millis()));
        }
        ++probe_.addresses;
        check(input.entity == "School" && input.field == "address" &&
                  input.function == "preparedAddress" && input.arguments.size() == 1 &&
                  input.arguments[0] == "server-prepared" && input.now.as_millis() > 0,
              "resolver receives exact declaring field, arguments and captured business time");
        if (mode == Mode::Throws) {
            throw std::runtime_error("EXTENSION_PRIVATE_PROVIDER_CANARY");
        }
        if (mode == Mode::Failure) {
            return Result::err(memory, teaql::ContextFixError{});
        }
        return Result::ok(memory,
                          mode == Mode::WrongType ? teaql::Value(memory, std::int64_t(7))
                                                  : teaql::Value(memory, probe_.address));
    }

private:
    Probe& probe_;
};

class AddressRules final : public domain::SchoolCheckerLogic {
public:
    using allocator_type = teaql::Allocator;

    AddressRules(std::allocator_arg_t, teaql::Allocator allocator, Probe& probe)
        : domain::SchoolCheckerLogic(std::allocator_arg, allocator), probe_(probe) {}

    std::span<const std::string_view> customContextFields() const override {
        static constexpr std::array<std::string_view, 1> fields{"address"};
        return fields;
    }

    void fixSchool(const teaql::UserContext& user_context,
                   domain::School& school,
                   teaql::CheckObjectStatus status,
                   const teaql::ObjectLocation& location,
                   teaql::CheckResults& results) const override {
        ++probe_.fixes;
        teaql::Vector<teaql::String> arguments(user_context.memory_resource());
        arguments.emplace_back("server-prepared");
        auto value = user_context.context_fix_value<teaql::String>(
            "School", "address", "preparedAddress", arguments, status, location, results);
        if (value) {
            school.updateAddress(*value);
        }
    }

private:
    Probe& probe_;
};

class TwoEntityReview final : public teaql::MutationPolicy {
public:
    using allocator_type = teaql::Allocator;
    mutable std::size_t calls = 0;
    bool deny = true;

    TwoEntityReview(std::allocator_arg_t, teaql::Allocator) {}

    teaql::MutationPolicyIdentity identity(teaql::Memory memory) const override {
        return teaql::MutationPolicyIdentity(std::allocator_arg,
                                             teaql::Allocator(memory),
                                             "school-extension-review",
                                             "1",
                                             "original-school-fixture-v1");
    }

    teaql::MutationDecision review(teaql::Memory memory,
                                   const teaql::UserContext& user_context,
                                   const teaql::MutationPlan& plan) const override {
        ++calls;
        check(user_context.user_identifier().value_or("") == "runtime-extension-reader",
              "whole-plan policy receives the actual native actor");
        const auto root = user_context.require_active_root("platform");
        check(root && root.value().get().id == 1 && plan.root_entity_type == "School" &&
                  !plan.request_key.empty() && plan.audit_reason && !plan.audit_reason->empty(),
              "whole-plan policy retains trusted root, real request identity and business reason");
        check(plan.operations.size() == 2, "policy sees the complete composed two-entity plan");
        bool school = false, type = false;
        for (const auto& operation : plan.operations) {
            check(operation.kind == teaql::MutationOperationKind::Update,
                  "policy reviews finalized update operations");
            if (operation.entity.entity == "School") {
                const auto* capacity = operation.changed_values.get("student_capacity");
                const auto* address = operation.changed_values.get("address");
                school = capacity && capacity->try_i64() == 850 && address &&
                         operation.original_version == 2;
            } else if (operation.entity.entity == "SchoolType") {
                type = operation.changed_values.get("name") && operation.original_version == 1;
            }
        }
        check(school && type,
              "policy receives finalized Fix values and both authoritative versions");
        if (deny) {
            return teaql::MutationDecision::deny(
                memory, "EXTENSION_PLAN_DENIED", "Synthetic two-entity review denial", {});
        }
        return teaql::MutationDecision::allow(memory);
    }
};

void registry_probe(teaql::UserContext& user_context) {
    std::cout << "RUNTIME_EXTENSION_BEGIN standalone-registries\n";
    auto& first = domain::repositoryRegistry(user_context);
    auto& second = domain::repositoryRegistry(user_context);
    check(&first != &second && first.contains("School") && second.contains("School"),
          "standalone generated repository registries are independent canonical-name allocations");
    check(!first.contains("school") && !first.contains("Missing"),
          "repository registry keys remain case-sensitive canonical entity names");
    check(!user_context.has_entity_data_service("School"),
          "allocating a registry does not install it");
    user_context.set_entity_registry(user_context, first);
    check(user_context.has_entity_data_service("School"),
          "explicit registration exposes the known entity");
    auto& schema = user_context.make<domain::LocalSchemaProvider>();
    const auto* descriptor = schema.get_entity("School");
    check(descriptor && !schema.get_entity("school") && descriptor != schema.get_entity("School"),
          "LocalSchemaProvider returns fresh descriptors and rejects case-mismatched names");
}

void install_rules(teaql::UserContext& user_context, Probe& probe) {
    auto& logic = user_context.make<AddressRules>(probe);
    auto& checker = user_context.make<domain::SchoolChecker>(logic);
    auto& adapter =
        user_context.make<teaql::TypedEntityChecker<domain::School, domain::SchoolChecker>>(
            user_context, checker);
    auto& module = domain::moduleWithBehaviorsAndCheckers(user_context);
    module.checker(user_context, adapter);
    user_context.with_module(module);
    for (const auto* descriptor : user_context.all_entities()) {
        check(user_context.has_checker(descriptor->name),
              "custom module preserves every generated Checker");
    }
}

domain::School& prepare(teaql::UserContext& user_context, std::string_view name) {
    auto Q = user_context.queries<domain::query_factory>();
    auto& school =
        Q.schools()
            .comment("Construct the complete extension fixture")
            .purpose("Verify delegated IDs and a prepared Context Fix through audited Save")
            .newEntity(user_context);
    school.updatePlatformId(1);
    school.updateSchoolTypeToPrimary();
    school.updateName(name);
    school.updateAddress("Client-supplied address must be replaced");
    school.updateEstablishedDate(teaql::Date::parse("2020-01-01").value());
    school.updateStudentCapacity(800);
    school.updateActive(true);
    return school;
}

const auto& read(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    return domain::require_value(
        Q.schools()
            .selectSelfFields()
            .orderByIdAsc()
            .limit(4)
            .comment("Read all persisted extension controls")
            .purpose("Compare complete state after the independent process restart")
            .executeForList(user_context)
            .wait());
}

void observe_executor(teaql::UserContext& user_context, Probe& probe, bool throws) {
    using Executor = domain::ServiceRuntimeExecutor;
    auto original = user_context.require_resource<Executor>();
    auto& executor = domain::require_value(original).get();
    Executor::QueryMetadataObserver observation(std::allocator_arg,
                                                teaql::Allocator(user_context.memory_resource()),
                                                [&probe, throws](const teaql::ExecutionMetadata&) {
                                                    ++probe.metadata;
                                                    if (throws) {
                                                        throw std::runtime_error(
                                                            "Synthetic metadata callback failure");
                                                    }
                                                });
    auto configured = user_context.make_ref<Executor>(
        executor.with_query_metadata_observer(std::move(observation)));
    user_context.register_executor(configured);
}

void review_plan(teaql::UserContext& user_context, const domain::School& original) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& type = domain::require_value(
        Q.schoolTypes()
            .withIdIs(1001)
            .selectSelfFields()
            .limit(1)
            .comment("Read the authoritative type before composing a two-entity edit")
            .purpose("Verify whole-plan review without changing generated implementation")
            .executeForOne(user_context)
            .wait());
    check(type.has_value(), "original constant type exists");
    auto& school = user_context.make<domain::School>(original);
    auto& edited_type = user_context.make<domain::SchoolType>(*type);
    school.updateStudentCapacity(850);
    edited_type.updateName("Reviewed Primary");
    domain::require_value(school.includePendingMutationsFrom(edited_type));
    auto& policy = user_context.make<TwoEntityReview>();
    auto* arena = dynamic_cast<teaql::Arena*>(user_context.memory_resource());
    check(arena, "policy resource belongs to an explicit Context arena");
    auto registry = user_context.make_ref<teaql::FunctionMutationPolicyRegistry>(
        [&policy, arena](teaql::Memory memory,
                         std::string_view) -> std::optional<teaql::MutationPolicyBorrow> {
            return teaql::MutationPolicyBorrow(
                std::allocator_arg, teaql::Allocator(memory), policy, *arena);
        });
    user_context.set_mutation_policy_registry(registry);
    std::cout << "RUNTIME_EXTENSION_BEGIN plan-denial\n";
    const auto& rejected = domain::AuditedSaveExt<domain::School>::save(
                               std::move(school).audit_as(
                                   "Review the complete School and type edit before persistence"),
                               user_context)
                               .wait();
    check(!rejected && rejected.error().kind() == teaql::RuntimeError::Kind::Policy &&
              rejected.error().message().find("EXTENSION_PLAN_DENIED") != teaql::String::npos &&
              policy.calls == 1,
          "whole-plan denial is a typed Policy failure");
    const auto& unchanged = read(user_context);
    check(domain::E::school(unchanged[0]).getVersion().unwrap() == 2 &&
              domain::E::school(unchanged[0]).getStudentCapacity().unwrap() == 801,
          "denied composed edit leaves the stored School unchanged");
    const auto& unchanged_type =
        domain::require_value(Q.schoolTypes()
                                  .withIdIs(1001)
                                  .selectSelfFields()
                                  .limit(1)
                                  .comment("Check denied child persistence")
                                  .purpose("Require both members to remain unchanged")
                                  .executeForOne(user_context)
                                  .wait());
    check(unchanged_type &&
              domain::E::schoolType(*unchanged_type).getName().unwrap() == "Primary" &&
              domain::E::schoolType(*unchanged_type).getVersion().unwrap() == 1,
          "denied composed edit leaves the stored SchoolType unchanged");
    policy.deny = false;
    std::cout << "RUNTIME_EXTENSION_BEGIN plan-retry\n";
    const auto& saved = domain::require_value(
        domain::AuditedSaveExt<domain::School>::save(
            std::move(school).audit_as("Accept the same retained two-entity pending edit"),
            user_context)
            .wait());
    check(policy.calls == 2 && domain::E::school(saved).getVersion().unwrap() == 3 &&
              domain::E::school(saved).getStudentCapacity().unwrap() == 850,
          "allowed retry persists the original retained pending plan");
}

int main(int argc, char** argv) {
    std::cout.setf(std::ios::unitbuf);
    try {
        check(argc == 3,
              "usage: teaql_runtime_extensions PHASE DATABASE; phases are documented in README.md");
        const std::string_view phase = argv[1];
        check(phase == "seed" || phase == "restart" || phase == "read" || phase == "policy" ||
                  phase == "read-policy" || phase == "reconfigure" || phase == "read-final" ||
                  phase == "reconcile" || phase == "read-reconciled",
              "known phase");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        registry_probe(user_context);
        auto& probe = user_context.make<Probe>();
        auto connection = user_context.make_resource_ref<teaql::SqliteConnection>(argv[2]);
        domain::require_value(domain::serviceRuntimeFromConnection(user_context, connection));
        user_context.set_user_identifier("runtime-extension-reader");
        auto& transport =
            user_context.make<teaql::SqliteMutationExecutor>(user_context.get(connection));
        auto& native_ids = user_context.make<teaql::SqliteIdSpaceGenerator>(transport);
        auto& ids = user_context.make<ObservedIds>(native_ids, probe);
        user_context.set_internal_id_generator(user_context, ids);
        auto& resolver = user_context.make<PreparedAddress>(probe);
        user_context.set_context_fix_resolver(user_context, resolver);
        install_rules(user_context, probe);
        if (phase == "seed" || phase == "reconcile") {
            domain::require_value(user_context.ensure_schema().wait());
            if (phase == "seed") {
                domain::require_value(
                    ids.ensure_floor(user_context.memory_resource(), "School", 9000));
            }
        } else {
            user_context.with_active_root("platform", 1);
        }
        std::cout << "RUNTIME_EXTENSION_BEGIN id-errors\n";
        for (auto mode :
             {ObservedIds::Mode::Zero, ObservedIds::Mode::Overflow, ObservedIds::Mode::Failure}) {
            ids.mode = mode;
            const auto result = user_context.next_id("School");
            check(
                !result && result.error().kind() == teaql::RuntimeError::Kind::IdGeneration,
                "custom refusal, range guard and native zero-ID rejection preserve typed failure");
        }
        ids.mode = ObservedIds::Mode::Delegate;
        const auto& before = read(user_context);
        if (phase == "seed") {
            check(before.len() == 0, "fresh extension database");
            auto& school = prepare(user_context, "Resolver School");
            check(domain::E::school(school).getId().unwrap() == 9001,
                  "new School uses the delegated persistent reserved floor");
            const auto& saved = domain::require_value(
                domain::AuditedSaveExt<domain::School>::save(
                    std::move(school).audit_as(
                        "Create with delegated IDs and trusted prepared address"),
                    user_context)
                    .wait());
            check(domain::E::school(saved).getAddress().unwrap() == probe.address &&
                      probe.resolves > 0 && probe.status == teaql::CheckObjectStatus::Create,
                  "prepared Context Fix persists through the generated audited Save path");
            auto& edit = user_context.make<domain::School>(saved);
            edit.updateStudentCapacity(801);
            probe.address = "Updated Prepared Road, Springfield";
            const auto& updated = domain::require_value(
                domain::AuditedSaveExt<domain::School>::save(
                    std::move(edit).audit_as("Update capacity with a server-prepared address"),
                    user_context)
                    .wait());
            check(domain::E::school(updated).getVersion().unwrap() == 2 &&
                      domain::E::school(updated).getAddress().unwrap() == probe.address &&
                      probe.status == teaql::CheckObjectStatus::Update,
                  "effective update receives the prepared resolver and advances version");
        } else if (phase == "restart") {
            check(before.len() == 1 && domain::E::school(before[0]).getId().unwrap() == 9001 &&
                      domain::E::school(before[0]).getVersion().unwrap() == 2,
                  "new process reads the original exact ID and version");
            auto& school = prepare(user_context, "Restart School");
            check(domain::E::school(school).getId().unwrap() == 9002,
                  "delegated SQLite generator survives process restart");
            domain::require_value(
                domain::AuditedSaveExt<domain::School>::save(
                    std::move(school).audit_as("Create second School after process restart"),
                    user_context)
                    .wait());
            for (auto mode : {PreparedAddress::Mode::WrongType,
                              PreparedAddress::Mode::Failure,
                              PreparedAddress::Mode::Throws}) {
                auto& invalid = prepare(user_context, "Rejected Resolver School");
                resolver.mode = mode;
                std::cout << "RUNTIME_EXTENSION_BEGIN resolver-rejection\n";
                const auto& result = domain::AuditedSaveExt<domain::School>::save(
                                         std::move(invalid).audit_as(
                                             "Reject incompatible or failed prepared Context data"),
                                         user_context)
                                         .wait();
                check(!result && result.error().kind() == teaql::RuntimeError::Kind::Check,
                      "resolver rejection remains a Check error");
                const auto& findings = result.error().check_results();
                check(findings.size() == 1 && findings[0].rule == teaql::CheckRule::InvalidType &&
                          findings[0].entity_type == "School" && !findings[0].input_value &&
                          !findings[0].system_value &&
                          findings[0].message == "Context Fix failed for this field",
                      "resolver rejection retains one safe declaring-field finding");
                check(result.error()
                              .to_string(user_context.memory_resource())
                              .find("EXTENSION_PRIVATE_PROVIDER_CANARY") == teaql::String::npos,
                      "provider diagnostics remain opaque in ordinary error rendering");
            }
            resolver.mode = PreparedAddress::Mode::Prepared;
        } else if (phase == "policy") {
            check(before.len() == 2, "two complete records before policy review");
            review_plan(user_context, before[0]);
        } else if (phase == "reconfigure") {
            check(before.len() == 2 && domain::E::school(before[0]).getVersion().unwrap() == 3,
                  "policy-approved state survives restart before reconfiguration");
            observe_executor(user_context, probe, false);
            (void)read(user_context);
            check(probe.metadata > 0,
                  "configured executor observer receives actual query completion");
            const auto old_metadata = probe.metadata, old_ids = probe.ids, old_fixes = probe.fixes,
                       old_addresses = probe.addresses, old_resolves = probe.resolves;
            domain::configureRuntime(user_context, argv[2]);
            (void)read(user_context);
            check(probe.metadata == old_metadata,
                  "configureRuntime replaces the observed executor for future queries");
            auto& school = prepare(user_context, "Reconfigured School");
            check(domain::E::school(school).getId().unwrap() == 9006 && probe.ids == old_ids,
                  "configureRuntime restores provider ID registration rather than the wrapper");
            const auto& saved = domain::require_value(
                domain::AuditedSaveExt<domain::School>::save(
                    std::move(school).audit_as(
                        "Verify replaced defaults after explicit reconfiguration"),
                    user_context)
                    .wait());
            check(
                domain::E::school(saved).getAddress().unwrap() ==
                        "Client-supplied address must be replaced" &&
                    probe.fixes == old_fixes && probe.addresses == old_addresses &&
                    probe.resolves > old_resolves,
                "default Checker is restored while the explicit resolver still handles model clocks");
        } else if (phase == "reconcile" || phase == "read-reconciled") {
            check(before.len() == 3 && domain::E::school(before[0]).getVersion().unwrap() == 3,
                  "controlled readiness retains the saved School population");
            auto Q = user_context.queries<domain::query_factory>();
            const auto& type = domain::require_value(
                Q.schoolTypes()
                    .withIdIs(1001)
                    .selectSelfFields()
                    .limit(1)
                    .comment("Read the model-owned constant after explicit reconciliation")
                    .purpose("Separate provisioned constants from configured-only business reads")
                    .executeForOne(user_context)
                    .wait());
            check(type && domain::E::schoolType(*type).getName().unwrap() == "Primary" &&
                      domain::E::schoolType(*type).getVersion().unwrap() == 3,
                  "explicit readiness reconciles model-owned constants and advances their version");
        } else if (phase == "read-policy" || phase == "read-final") {
            check(before.len() == (phase == "read-policy" ? 2 : 3) &&
                      domain::E::school(before[0]).getVersion().unwrap() == 3 &&
                      domain::E::school(before[0]).getStudentCapacity().unwrap() == 850,
                  "new process reads the exact accepted plan and reconfiguration population");
        } else {
            check(before.len() == 2 && domain::E::school(before[0]).getId().unwrap() == 9001 &&
                      domain::E::school(before[1]).getId().unwrap() == 9002 &&
                      domain::E::school(before[0]).getStudentCapacity().unwrap() == 801 &&
                      domain::E::school(before[1]).getStudentCapacity().unwrap() == 800,
                  "separate read process retains both exact complete business rows");
        }
        std::cout << "RUNTIME_EXTENSION_BEGIN executor-observation\n";
        const auto old_metadata = probe.metadata;
        observe_executor(user_context, probe, false);
        (void)read(user_context);
        check(probe.metadata > old_metadata,
              "registered copied executor observes successful native Q");
        const auto successful_observation = probe.metadata;
        observe_executor(user_context, probe, true);
        (void)read(user_context);
        check(probe.metadata > successful_observation,
              "metadata callback exception is isolated from the successful query");
        auto& empty = user_context.make<teaql::InMemoryEntityRegistry>();
        user_context.set_entity_registry(user_context, empty);
        check(user_context.has_entity_data_service("School"),
              "metadata fallback means an empty repository registry is not a permission deny-list");
        const auto& after = read(user_context);
        check(after.len() == (phase == "seed" ? 1
                              : (phase == "reconfigure" || phase == "read-final" ||
                                 phase == "reconcile" || phase == "read-reconciled")
                                  ? 3
                                  : 2),
              "actual native Q remains available through metadata and installed executor");
        std::cout << "RUNTIME_EXTENSION_RESULT phase=" << phase << " rows=" << after.len()
                  << " resolverCalls=" << probe.resolves << " idCalls=" << probe.ids
                  << " floorCalls=" << probe.floors << '\n';
        std::cout << "RUNTIME_EXTENSION_OK " << phase << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "RUNTIME_EXTENSION_FAILED " << error.what() << '\n';
        return 1;
    }
}
