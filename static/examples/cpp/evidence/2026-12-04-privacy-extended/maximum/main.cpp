#include <school_management_service.hpp>
#include <teaql/runtime/event.hpp>
#include <iostream>
#include <map>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>

namespace domain = school_management_service;
constexpr std::string_view address_canary = "SYNTHETIC-ADDRESS-EXTENDED-2026";
constexpr std::string_view payload_canary = "SYNTHETIC-PAYLOAD-EXTENDED-2026";
constexpr std::string_view contact_canary = "SYNTHETIC-CONTACT-EXTENDED-2026";
constexpr std::string_view password_canary = "SYNTHETIC-PASSWORD-EXTENDED-2026";
constexpr std::string_view normal_json =
    R"({"memo":"SYNTHETIC-PAYLOAD-EXTENDED-2026","items":[1,null,true]})";
constexpr std::string_view secret_json =
    R"({"memo":"SYNTHETIC-PAYLOAD-EXTENDED-2026","credentials":{"password":"SYNTHETIC-PASSWORD-EXTENDED-2026"}})";

void check(bool ok, std::string_view label) {
    if (!ok) {
        throw std::runtime_error(std::string(label));
    }
    std::cout << "PASS " << label << '\n';
}

struct Observation {
    bool masked = false, truncated = false;
    std::optional<std::string> value;
    std::optional<std::size_t> raw_length, output_length;
};

class Inspect final : public teaql::SafeAuditEventSink {
public:
    using allocator_type = teaql::Allocator;
    mutable std::size_t events = 0;
    // Application-owned copies solely for this fixture, never retained TeaQL borrows.
    mutable std::map<std::string, Observation> fields;

    Inspect(std::allocator_arg_t, teaql::Allocator) {}

    teaql::RuntimeHookResult on_safe_event(teaql::Memory memory,
                                           const teaql::UserContext&,
                                           const teaql::SafeAuditEvent& event) const override {
        if (event.entity != "School") {
            return teaql::RuntimeHookResult::ok(memory, {});
        }
        ++events;
        for (const auto& field : event.fields) {
            Observation value{
                field.masked, field.truncated, {}, field.raw_length, field.output_length};
            if (field.value) {
                value.value = std::string(*field.value);
            }
            fields[std::string(field.name)] = std::move(value);
            std::cout << "AUDIT_FIELD {\"name\":" << teaql::Json(memory, field.name).dump(memory)
                      << ",\"masked\":" << (field.masked ? "true" : "false")
                      << ",\"truncated\":" << (field.truncated ? "true" : "false") << ",\"value\":";
            if (field.value) {
                std::cout << teaql::Json(memory, *field.value).dump(memory);
            } else {
                std::cout << "null";
            }
            std::cout << ",\"rawLength\":";
            if (field.raw_length) {
                std::cout << *field.raw_length;
            } else {
                std::cout << "null";
            }
            std::cout << ",\"outputLength\":";
            if (field.output_length) {
                std::cout << *field.output_length;
            } else {
                std::cout << "null";
            }
            std::cout << "}\n";
        }
        return teaql::RuntimeHookResult::ok(memory, {});
    }

    const Observation& field(std::string_view name) const {
        auto found = fields.find(std::string(name));
        check(found != fields.end(), "actual changed field reaches custom safe sink");
        return found->second;
    }
};

template <class Model>
void verify_business(teaql::UserContext& user_context,
                     const Model& school,
                     std::string_view state) {
    auto E = domain::E::school(school);
    const auto version = state == "seed" ? 1 : state == "secret" ? 2 : 3;
    check(E.getId().unwrap() == 1 && E.getVersion().unwrap() == version,
          "exact persisted identity and optimistic version");
    check(E.getAddress().unwrap() == address_canary, "business address remains intact");
    if (state == "secret") {
        auto value = E.getContactHint().eval();
        check(value && value->has_value() && **value == contact_canary,
              "loaded contact text remains intact");
    } else {
        check(E.getContactHint().isNull(), "contact SQL NULL is loaded NULL");
    }
    if (state == "clear") {
        check(E.getAuditPayload().isNull(), "cleared structured field is loaded NULL");
    } else {
        auto expected = teaql::Json::parse(user_context.memory_resource(),
                                           state == "seed" ? normal_json : secret_json);
        auto value = E.getAuditPayload().eval();
        check(expected && value && value->has_value() && **value == *expected,
              "typed JSON preserves complete business payload");
    }
}

void verify_sink(const Inspect& sink, std::string_view phase, bool plain) {
    check(sink.events > 0, "actual Save delivers custom safe event");
    if (phase == "seed") {
        const auto& address = sink.field("address");
        check(address.masked == !plain && address.truncated && address.value == "...6" &&
                  address.raw_length == 31 && address.output_length == 4,
              "generated maximum truncates masked or acknowledged address to four scalars");
    }
    const auto& contact = sink.field("contact_hint");
    check(contact.masked == !plain && contact.value.has_value(),
          "nullable safe presentation state");
    if (phase == "secret") {
        check(contact.value == "...6" && contact.truncated && contact.raw_length == 31 &&
                  contact.output_length == 4,
              "generated maximum truncates changed contact");
    } else {
        check(*contact.value == (plain ? "Null" : "****") && !contact.truncated &&
                  contact.raw_length == 4 && contact.output_length == 4,
              "SQL NULL display at exact maximum is not truncated");
    }
    const auto& payload = sink.field("audit_payload");
    if (phase == "seed") {
        check(payload.masked == !plain && payload.value == "...)" && payload.truncated &&
                  payload.raw_length == 110 && payload.output_length == 4,
              "generated maximum truncates typed JSON safe presentation");
    } else {
        check(payload.masked && payload.value == "[REDACTED]" && payload.output_length == 10 &&
                  !payload.truncated && payload.raw_length == (phase == "secret" ? 144 : 4),
              "typed credential redaction overrides model maximum even for old value");
    }
    for (const auto& [_, field] : sink.fields) {
        check(!field.value || field.value->find(password_canary) == std::string::npos,
              "custom safe sink never receives synthetic password marker");
    }
}

void helpers(teaql::UserContext& user_context) {
    auto memory = user_context.memory_resource();
    teaql::Vector<teaql::String> masks(memory);
    masks.emplace_back("address");
    unsetenv("TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS");
    auto absent = teaql::build_safe_audit_field(memory, "address", {}, masks, {});
    check(!absent.value && !absent.masked && !absent.raw_length && !absent.output_length,
          "helper absent input is not a serialized SQL NULL");
    for (const auto& [input, expected] :
         std::initializer_list<std::pair<std::string_view, std::string_view>>{
             {"abcdefg", "*******"},
             {"abcdefgh", "ab****gh"},
             {"abcdefghij", "ab******ij"},
             {"1234567890", "**********"},
             {"甲乙丙丁戊己庚辛壬癸", "甲乙******壬癸"}}) {
        auto field = teaql::build_safe_audit_field(memory, "address", input, masks, {});
        check(field.masked && field.value == expected && field.mask_reason == "_audit_mask_fields",
              "exact numeric, short, boundary or Unicode mask");
    }
    for (const auto& [limit, expected] :
         std::initializer_list<std::pair<std::size_t, std::string_view>>{{0, ""},
                                                                         {1, "*"},
                                                                         {2, "**"},
                                                                         {3, "***"},
                                                                         {4, "...i"},
                                                                         {5, "a...i"},
                                                                         {6, "a...hi"},
                                                                         {9, "abcdefghi"}}) {
        auto field = teaql::build_safe_audit_field(memory, "memo", "abcdefghi", {}, limit);
        check(field.value == expected && field.raw_length == 9 && field.output_length == limit &&
                  field.truncated == (limit < 9),
              "exact truncation edge and metadata");
    }
    auto unicode = teaql::build_safe_audit_field(memory, "memo", "甲乙丙丁戊己庚辛壬癸", {}, 6);
    check(unicode.value == "甲...壬癸" && unicode.raw_length == 10 && unicode.output_length == 6,
          "truncation counts Unicode scalar values instead of UTF-8 bytes");
    const std::string invalid(1, char(0xff));
    bool rejected = false;
    try {
        (void)teaql::build_safe_audit_field(memory, "memo", invalid, {}, {});
    } catch (const std::invalid_argument&) {
        rejected = true;
    }
    check(rejected, "invalid UTF-8 is rejected rather than logged");
    for (const auto value : {"", "true", "i_understand_sensitive_data_may_be_written_to_disk"}) {
        setenv("TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS", value, 1);
        auto field = teaql::build_safe_audit_field(memory, "address", "abcdefghij", masks, {});
        check(field.masked && field.value == "ab******ij",
              "empty, invalid or wrong-case acknowledgement does not reveal");
    }
    setenv("TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS",
           "I_UNDERSTAND_SENSITIVE_DATA_MAY_BE_WRITTEN_TO_DISK",
           1);
    auto plain = teaql::build_safe_audit_field(memory, "address", "abcdefghij", masks, {});
    check(!plain.masked && plain.value == "abcdefghij",
          "explicit acknowledgement takes effect on the same owning LogManager");
    for (const auto name : {"password",
                            "passwd",
                            "passphrase",
                            "private_key",
                            "client_secret",
                            "access_token",
                            "refresh-token",
                            "idToken",
                            "api_key",
                            "Authorization",
                            "credentials",
                            "session_token",
                            "magic_link_token"}) {
        auto field = teaql::build_safe_audit_field(memory, name, password_canary, {}, {});
        check(field.masked && field.value == "[REDACTED]",
              "credential name redaction overrides acknowledgement");
    }
    auto opaque = teaql::build_safe_audit_field(memory, "memo", secret_json, {}, {});
    check(!opaque.masked && opaque.value &&
              opaque.value->find(password_canary) != teaql::String::npos,
          "string-only helper does not parse opaque JSON text for nested credentials");
    unsetenv("TEAQL_ALLOW_SENSITIVE_PLAINTEXT_LOGS");
    check(teaql::build_safe_audit_field(memory, "address", "abcdefghij", masks, {}).masked,
          "plaintext acknowledgement is read per helper call, not cached as enabled");
}

int main(int argc, char** argv) {
    std::cout.setf(std::ios::unitbuf);
    try {
        check(
            argc == 4,
            "usage: privacy_extended seed|secret|clear|read-seed|read-secret|read-clear|helpers masked|plain DATABASE");
        const std::string_view phase = argv[1], expected = argv[2];
        check(expected == "masked" || expected == "plain", "known expected privacy policy");
        const bool plain = expected == "plain";
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        if (phase == "helpers") {
            helpers(user_context);
            std::cout << "PRIVACY_EXTENDED_OK helpers\n";
            return 0;
        }
        check(phase == "seed" || phase == "secret" || phase == "clear" || phase == "read-seed" ||
                  phase == "read-secret" || phase == "read-clear",
              "known business phase");
        domain::configureRuntime(user_context, argv[3]);
        if (phase == "seed") {
            domain::require_value(user_context.ensure_schema().wait());
        } else {
            user_context.with_active_root("platform", 1);
        }
        auto& sink = user_context.make<Inspect>();
        user_context.set_custom_event_sink(user_context, sink);
        auto Q = user_context.queries<domain::query_factory>();
        if (phase == "seed") {
            const auto& before =
                domain::require_value(Q.schools()
                                          .limit(1)
                                          .comment("Check a fresh synthetic privacy fixture")
                                          .purpose("Preserve earlier privacy evidence")
                                          .executeForList(user_context)
                                          .wait());
            check(before.len() == 0, "fresh business database");
            auto& school = Q.schools()
                               .comment("Create the complete masked School fixture")
                               .purpose("Verify JSON and nullable audit behavior")
                               .newEntity(user_context);
            school.updatePlatformId(1);
            school.updateSchoolTypeToPrimary();
            school.updateName("Extended privacy fixture");
            school.updateAddress(address_canary);
            school.updateEstablishedDate(teaql::Date::parse("1995-09-01").value());
            school.updateStudentCapacity(800);
            school.updateActive(true);
            school.updateContactHint(std::nullopt);
            auto payload = teaql::Json::parse(user_context.memory_resource(), normal_json);
            check(bool(payload), "synthetic JSON parses");
            school.updateAuditPayload(payload);
            const auto& saved = domain::require_value(
                domain::AuditedSaveExt<domain::School>::save(
                    std::move(school).audit_as("Create the synthetic masked-field fixture"),
                    user_context)
                    .wait());
            verify_business(user_context, saved, "seed");
            verify_sink(sink, phase, plain);
        } else {
            const auto& existing = domain::require_value(
                Q.schools()
                    .selectSelfFields()
                    .withIdIs(1)
                    .limit(1)
                    .comment("Load the complete current synthetic School")
                    .purpose("Keep authoritative state and original optimistic version")
                    .executeForOne(user_context)
                    .wait());
            check(bool(existing), "retained School is present");
            if (phase.starts_with("read-")) {
                verify_business(user_context, *existing, phase.substr(5));
                const auto& minimal =
                    domain::require_value(Q.schoolsMinimal()
                                              .withIdIs(1)
                                              .limit(1)
                                              .comment("Read only the existing identity")
                                              .purpose("Preserve NotLoaded separately from NULL")
                                              .executeForOne(user_context)
                                              .wait());
                check(minimal && domain::E::school(*minimal).getContactHint().tryEval().isErr(),
                      "unselected nullable field stays NotLoaded");
            } else {
                verify_business(user_context, *existing, phase == "secret" ? "seed" : "secret");
                auto& edited = user_context.make<domain::School>(*existing);
                if (phase == "secret") {
                    const std::optional<teaql::String> contact{
                        std::in_place, contact_canary, user_context.memory_resource()};
                    edited.updateContactHint(contact);
                    auto payload = teaql::Json::parse(user_context.memory_resource(), secret_json);
                    check(bool(payload), "synthetic credential JSON parses");
                    edited.updateAuditPayload(payload);
                } else {
                    edited.updateContactHint(std::nullopt);
                    edited.updateAuditPayload(std::nullopt);
                }
                const auto& saved = domain::require_value(
                    domain::AuditedSaveExt<domain::School>::save(
                        std::move(edited).audit_as(
                            "Change synthetic nullable and credential-bearing fields"),
                        user_context)
                        .wait());
                verify_business(user_context, saved, phase);
                verify_sink(sink, phase, plain);
            }
        }
        std::cout << "PRIVACY_EXTENDED_OK " << phase << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "PRIVACY_EXTENDED_FAILED " << error.what() << '\n';
        return 1;
    }
}
