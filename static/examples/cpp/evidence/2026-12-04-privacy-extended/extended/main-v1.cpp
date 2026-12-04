#include <school_management_service.hpp>
#include <teaql/runtime/event.hpp>
#include <iostream>
#include <stdexcept>
#include <string_view>

namespace domain = school_management_service;
constexpr std::string_view address_canary = "SYNTHETIC-ADDRESS-EXTENDED-2026";
constexpr std::string_view payload_canary = "SYNTHETIC-PAYLOAD-EXTENDED-2026";
constexpr std::string_view payload_text = R"({"memo":"SYNTHETIC-PAYLOAD-EXTENDED-2026","items":[1,null,true]})";
void check(bool ok, std::string_view label) {
    if (!ok) throw std::runtime_error(std::string(label));
    std::cout << "PASS " << label << '\n';
}
class Inspect final : public teaql::SafeAuditEventSink {
public:
    using allocator_type = teaql::Allocator;
    mutable std::size_t school_events = 0, fields = 0, masked = 0;
    mutable bool leaked = false;
    Inspect(std::allocator_arg_t, teaql::Allocator) {}
    teaql::RuntimeHookResult on_safe_event(teaql::Memory memory, const teaql::UserContext&,
                                           const teaql::SafeAuditEvent& event) const override {
        if (event.entity != "School") return teaql::RuntimeHookResult::ok(memory, {});
        ++school_events;
        for (const auto& field : event.fields) {
            ++fields; if (field.masked) ++masked;
            if (field.value) leaked = leaked || field.value->find(address_canary) != teaql::String::npos || field.value->find(payload_canary) != teaql::String::npos;
            std::cout << "AUDIT_FIELD {\"name\":" << teaql::Json(memory, field.name).dump(memory)
                      << ",\"masked\":" << (field.masked ? "true" : "false")
                      << ",\"truncated\":" << (field.truncated ? "true" : "false")
                      << ",\"value\":";
            if (field.value) std::cout << teaql::Json(memory, *field.value).dump(memory);
            else std::cout << "null";
            std::cout << ",\"rawLength\":";
            if (field.raw_length) std::cout << *field.raw_length; else std::cout << "null";
            std::cout << ",\"outputLength\":";
            if (field.output_length) std::cout << *field.output_length; else std::cout << "null";
            std::cout << "}\n";
        }
        return teaql::RuntimeHookResult::ok(memory, {});
    }
};
int main(int argc, char** argv) {
    try {
        if (argc != 2) throw std::invalid_argument("usage: privacy_extended NEW_DATABASE");
        teaql::GlobalContext global;
        auto owner = global.make_user_context(); auto& context = *owner;
        domain::configureRuntime(context, argv[1]);
        auto& sink = context.make<Inspect>(); context.set_custom_event_sink(context, sink);
        domain::require_value(context.ensure_schema().wait());
        auto Q = context.queries<domain::query_factory>();
        const auto& before = domain::require_value(Q.schools().limit(1).comment("Check a fresh synthetic privacy fixture").purpose("Preserve all previous audit evidence").executeForList(context).wait());
        check(before.len() == 0, "fresh business database");
        auto& school = Q.schools().comment("Prepare a complete masked School").purpose("Observe actual audited JSON and nullable field changes").newEntity(context);
        school.updatePlatformId(1); school.updateSchoolTypeToPrimary();
        school.updateName("Extended privacy fixture"); school.updateAddress(address_canary);
        school.updateEstablishedDate(teaql::Date::parse("1995-09-01").value());
        school.updateStudentCapacity(800); school.updateActive(true);
        school.updateContactHint(std::nullopt);
        auto payload = teaql::Json::parse(context.memory_resource(), payload_text);
        check(payload.has_value(), "synthetic structured payload parses");
        school.updateAuditPayload(payload);
        const auto& saved = domain::require_value(domain::AuditedSaveExt<domain::School>::save(std::move(school).audit_as("Verify masked structured and NULL fields"), context).wait());
        check(domain::E::school(saved).getAddress().unwrap() == address_canary, "business address stays intact");
        check(!domain::E::school(saved).getContactHint().unwrap().has_value(), "business NULL remains loaded NULL");
        const auto payload_field = domain::E::school(saved).getAuditPayload();
        check(payload_field.unwrap().has_value() && *payload_field.unwrap() == *payload, "structured business value stays intact");
        check(sink.school_events > 0 && sink.fields > 0, "actual Save reaches custom safe sink");
        check(!sink.leaked, "declared fields conceal complete synthetic markers");
        check(sink.masked >= 2, "address and structured payload are marked masked");
        std::cout << "PRIVACY_EXTENDED_INITIAL_OK " << sink.school_events << ' ' << sink.masked << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "PRIVACY_EXTENDED_FAILED " << error.what() << '\n'; return 1;
    }
}
