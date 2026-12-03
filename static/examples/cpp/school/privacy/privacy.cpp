#include <school_management_service.hpp>
#include <teaql/runtime/event.hpp>
#include <cstdlib>
#include <iostream>
#include <stdexcept>
#include <string>
#include <string_view>

namespace domain = school_management_service;
constexpr std::string_view canary = "SYNTHETIC-ADDRESS-CANARY-2026";

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

class InspectSafeEvents final : public teaql::SafeAuditEventSink {
public:
    using allocator_type = teaql::Allocator;
    mutable bool saw_address = false;
    mutable bool address_masked = true;
    mutable bool plaintext_seen = false;

    InspectSafeEvents(std::allocator_arg_t, teaql::Allocator) {}

    teaql::RuntimeHookResult on_safe_event(teaql::Memory memory,
                                           const teaql::UserContext&,
                                           const teaql::SafeAuditEvent& event) const override {
        for (const auto& field : event.fields) {
            if (field.name == "address") {
                saw_address = true;
                address_masked = address_masked && field.masked;
                plaintext_seen = plaintext_seen ||
                                 (field.value && field.value->find(canary) != teaql::String::npos);
            }
        }
        return teaql::RuntimeHookResult::ok(memory, {});
    }
};

int main(int argc, char** argv) {
    try {
        if (argc != 3 ||
            (std::string_view(argv[1]) != "masked" && std::string_view(argv[1]) != "control")) {
            throw std::invalid_argument("usage: teaql_school_privacy masked|control DATABASE_PATH");
        }
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::configureRuntime(user_context, argv[2]);
        auto& sink = user_context.make<InspectSafeEvents>();
        user_context.set_custom_event_sink(user_context, sink);
        domain::require_value(user_context.ensure_schema().wait());
        auto Q = user_context.queries<domain::query_factory>();
        const auto& initial =
            domain::require_value(Q.schools()
                                      .limit(1)
                                      .comment("Check the clean synthetic privacy database")
                                      .purpose("Avoid overwriting a retained privacy run")
                                      .executeForList(user_context)
                                      .wait());
        check(initial.len() == 0, "clean privacy fixture database");
        auto& school = Q.schools()
                           .comment("Prepare a synthetic privacy fixture")
                           .purpose("Verify declared audit masking in the actual Save path")
                           .newEntity(user_context);
        school.updatePlatformId(1);
        school.updateSchoolTypeToPrimary();
        school.updateName("Privacy fixture school");
        school.updateAddress(canary);
        school.updateEstablishedDate(teaql::Date::parse("1995-09-01").value());
        school.updateStudentCapacity(800);
        school.updateActive(true);
        const auto& saved = domain::require_value(
            domain::AuditedSaveExt<domain::School>::save(
                std::move(school).audit_as("Verify safe application audit delivery"), user_context)
                .wait());
        check(domain::E::school(saved).getAddress().unwrap() == canary,
              "masking preserves the business value");
        check(sink.saw_address, "safe application sink receives the changed address field");
        if (std::string_view(argv[1]) == "masked") {
            check(sink.address_masked && !sink.plaintext_seen,
                  "declared address mask reaches the custom sink");
        } else {
            check(!sink.address_masked && sink.plaintext_seen,
                  "unmasked control exposes the synthetic field to its sink");
        }
        setenv("TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS",
               "I_UNDERSTAND_SENSITIVE_DATA_MAY_BE_WRITTEN_TO_DISK",
               1);
        auto credential = teaql::build_safe_audit_field(
            user_context.memory_resource(), "password", canary, {}, {});
        check(credential.masked && credential.value == "[REDACTED]",
              "credential redaction wins over plaintext acknowledgement");
        unsetenv("TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS");
        std::cout << "SCHOOL_CPP_PRIVACY_OK " << argv[1] << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_PRIVACY_FAILED " << error.what() << '\n';
        return 1;
    }
}
