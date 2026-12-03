#include <scalar_type_conformance_service.hpp>
#include <cstdint>
#include <concepts>
#include <type_traits>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>

namespace domain = scalar_type_conformance_service;
using Probe = domain::ScalarTypeProbe;

void check(bool condition, std::string_view label) {
    if (!condition) {
        throw std::runtime_error(std::string(label));
    }
    std::cout << "PASS " << label << '\n';
}

template <class Query>
void expect(teaql::UserContext& user_context,
            Query&& query,
            std::size_t expected,
            std::string_view label) {
    std::cout << "NULLABLE_QUERY_BEGIN " << label << '\n';
    const auto& rows = domain::require_value(
        query.withTypePlatformIs(1)
            .orderByIdAsc()
            .limit(2)
            .comment(label)
            .purpose("Verify NULL and false remain distinct in the complete scalar model")
            .executeForList(user_context)
            .wait());
    check(rows.len() == expected, label);
    if (expected) {
        check(domain::E::scalarTypeProbe(rows[0]).getId().unwrap() == 1,
              "the original scalar record is selected");
    }
    std::cout << "NULLABLE_QUERY_RESULT " << label << " count=" << rows.len() << '\n';
}

void observe(teaql::UserContext& user_context, std::string_view state) {
    auto Q = user_context.queries<domain::query_factory>();
    const bool is_null = state == "null";
    const bool is_true = state == "known";
    expect(user_context,
           Q.scalarTypeProbes().whichAreOptionalBoolean(),
           is_true ? 1 : 0,
           "boolean-true");
    expect(user_context,
           Q.scalarTypeProbes().whichAreNotOptionalBoolean(),
           !is_null && !is_true ? 1 : 0,
           "boolean-false");
    expect(user_context,
           Q.scalarTypeProbes().withOptionalBooleanIsUnknown(),
           is_null ? 1 : 0,
           "boolean-unknown");
    expect(user_context,
           Q.scalarTypeProbes().withOptionalBooleanIsKnown(),
           is_null ? 0 : 1,
           "boolean-known");
    expect(user_context,
           Q.scalarTypeProbes().withOptionalStringIsUnknown(),
           is_true ? 0 : 1,
           "string-unknown");
    expect(user_context,
           Q.scalarTypeProbes().withOptionalStringIsKnown(),
           is_true ? 1 : 0,
           "string-known");
    std::cout << "NULLABLE_QUERY_BEGIN loaded-null-vs-not-loaded\n";
    const auto& one = domain::require_value(
        Q.scalarTypeProbes()
            .withIdIs(1)
            .selectSelfFields()
            .limit(1)
            .comment("Read loaded nullable values with their actual version")
            .purpose("Preserve a loaded NULL without treating it as NotLoaded")
            .executeForOne(user_context)
            .wait());
    check(one.has_value(), "scalar record remains persisted");
    auto E = domain::E::scalarTypeProbe(*one);
    check(!E.getOptionalBoolean().tryEval().isErr() && !E.getOptionalString().tryEval().isErr(),
          "selected nullable fields are loaded even when NULL");
    const auto boolean_result = E.getOptionalBoolean().tryEval();
    const auto text_result = E.getOptionalString().tryEval();
    const auto& boolean = boolean_result.value();
    const auto& text = text_result.value();
    static_assert(
        std::same_as<std::remove_cvref_t<decltype(boolean)>, std::optional<std::optional<bool>>>);
    check(boolean.has_value() == !is_null &&
              (!boolean || (boolean->has_value() && **boolean == is_true)),
          "E outer presence and native optional Boolean value are separate");
    check(text.has_value() == is_true && (!text || (text->has_value() && **text == "Now known")),
          "E loaded SQL NULL versus known optional text");
    if (!is_true) {
        bool rejected = false;
        try {
            (void)E.getOptionalString().unwrap();
        } catch (const std::logic_error& error) {
            rejected = std::string_view(error.what()) == "Value was legitimately null in database!";
        }
        check(rejected, "unwrap requires non-NULL even for a nullable native carrier");
    }
    const auto& minimal =
        domain::require_value(Q.scalarTypeProbesMinimal()
                                  .withIdIs(1)
                                  .limit(1)
                                  .comment("Deliberately omit nullable fields from the projection")
                                  .purpose("Distinguish NotLoaded from loaded SQL NULL")
                                  .executeForOne(user_context)
                                  .wait());
    check(minimal && domain::E::scalarTypeProbe(*minimal).getOptionalBoolean().tryEval().isErr(),
          "omitted nullable Boolean is NotLoaded");
    std::cout << "NULLABLE_QUERY_STATE " << state << " version=" << E.getVersion().unwrap()
              << " boolean=" << (boolean ? **boolean ? "true" : "false" : "NULL")
              << " string=" << (text ? "known" : "NULL") << '\n';
}

void change(teaql::UserContext& user_context, bool known) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& one = domain::require_value(
        Q.scalarTypeProbes()
            .withIdIs(1)
            .selectSelfFields()
            .limit(1)
            .comment("Load complete current scalar state before the controlled nullable edit")
            .purpose("Update the dedicated query fixture without touching retained evidence")
            .executeForOne(user_context)
            .wait());
    check(one.has_value(), "edit target exists");
    auto& edit = user_context.make<Probe>(*one);
    edit.updateOptionalBoolean(known ? std::optional<bool>(true) : std::nullopt);
    if (known) {
        edit.updateOptionalString(std::optional<teaql::String>(
            std::in_place, "Now known", user_context.memory_resource()));
    }
    domain::require_value(
        domain::AuditedSaveExt<Probe>::save(
            std::move(edit).audit_as(known ? "Restore known nullable query controls"
                                           : "Set optional Boolean to NULL for query verification"),
            user_context)
            .wait());
}

int main(int argc, char** argv) {
    std::cout.setf(std::ios::unitbuf);
    try {
        check(
            argc == 3,
            "usage: teaql_nullable_queries observe|to-null|read-null|to-known|read-known DATABASE");
        const std::string_view phase = argv[1];
        check(phase == "observe" || phase == "to-null" || phase == "read-null" ||
                  phase == "to-known" || phase == "read-known",
              "known phase");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::setup(user_context, argv[2]);
        user_context.set_user_identifier("nullable-query-verifier");
        if (phase == "to-null" || phase == "to-known") {
            change(user_context, phase == "to-known");
        }
        observe(user_context,
                phase == "observe"                           ? "initial"
                : phase == "to-null" || phase == "read-null" ? "null"
                                                             : "known");
        std::cout << "NULLABLE_QUERY_OK phase=" << phase << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "NULLABLE_QUERY_FAILED " << error.what() << '\n';
        return 1;
    }
}
