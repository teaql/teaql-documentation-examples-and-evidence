#include <school_management_service.hpp>
#include <teaql/core/dynamic_search.hpp>
#include <teaql/runtime/generated_dynamic_json.hpp>
#include <teaql/runtime/expression_evaluation.hpp>
#include <array>
#include <cstdint>
#include <fstream>
#include <initializer_list>
#include <optional>
#include <string>
#include <vector>
#include <iostream>
#include <stdexcept>
#include <string_view>

namespace domain = school_management_service;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

struct Seed {
    std::string_view name;
    std::int64_t capacity;
    bool active;
};

constexpr std::array seeds{Seed{"Robert Academy", 100, true},
                           Seed{"Rupert Academy", 200, true},
                           Seed{"Alice Academy", 300, false}};

void seed(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& before =
        domain::require_value(Q.schoolsMinimal()
                                  .limit(1)
                                  .comment("Check the fresh query-profile fixture")
                                  .purpose("Prevent duplicate School query-profile data")
                                  .executeForList(user_context)
                                  .wait());
    check(before.len() == 0, "fresh School query-profile database");
    for (const auto& input : seeds) {
        auto& school = Q.schools()
                           .comment("Construct one complete query-profile School")
                           .purpose("Create the three distinct phonetic and Boolean controls")
                           .newEntity(user_context);
        school.updatePlatformId(1);
        school.updateName(input.name);
        school.updateAddress("12 River Road, Springfield");
        school.updateEstablishedDate(teaql::Date::parse("2020-01-01").value());
        school.updateStudentCapacity(input.capacity);
        school.updateActive(input.active);
        school.updateSchoolTypeToPrimary();
        domain::require_value(
            domain::AuditedSaveExt<domain::School>::save(
                std::move(school).audit_as("Create School query-profile fixture"), user_context)
                .wait());
    }
}

class ActiveSchoolPolicy final : public teaql::RequestPolicy {
    teaql::SelectQuery population_;

public:
    using allocator_type = teaql::Allocator;

    ActiveSchoolPolicy(std::allocator_arg_t,
                       teaql::Allocator allocator,
                       const teaql::SelectQuery& population)
        : population_(std::allocator_arg, allocator, population) {}

    teaql::RuntimeHookResult enforce_select(teaql::Memory memory,
                                            const teaql::UserContext& user_context,
                                            teaql::SelectQuery& query) const override {
        using Result = teaql::RuntimeHookResult;
        auto root = user_context.require_active_root("platform");
        if (user_context.user_identifier() !=
                std::optional<std::string_view>("query-profile-reader") ||
            !root || root.value().get().id != 1) {
            return Result::err(
                memory, teaql::RuntimeError::policy(memory, "Trusted School reader missing"));
        }
        if (query.entity == population_.entity) {
            query.and_filter(*population_.predicate);
            if (!query.slice) {
                query.limit(3);
            } else if (query.slice->limit > 3) {
                query.slice->limit = 3;
            }
        }
        return Result::ok(memory, {});
    }
};

void trusted_reader(teaql::UserContext& user_context) {
    user_context.set_user_identifier("query-profile-reader");
    auto Q = user_context.queries<domain::query_factory>();
    const auto population = Q.schools().withPlatformIs(1).whichAreActive().coreQuery();
    auto& policy = user_context.make<ActiveSchoolPolicy>(population);
    user_context.set_request_policy(user_context, policy);
    auto root = user_context.require_active_root("platform");
    std::cout << "QUERY_PROFILE_TRUSTED_CONTEXT actor=" << user_context.user_identifier().value()
              << " root=" << domain::require_value(root).get().id << '\n';
}

template <class Query>
void expect_ids(teaql::UserContext& user_context,
                Query&& query,
                std::initializer_list<std::uint64_t> expected,
                std::string_view label) {
    std::cout << "QUERY_PROFILE_BEGIN " << label << '\n';
    const auto& rows =
        domain::require_value(query.orderByIdAsc()
                                  .comment(label)
                                  .purpose("Find only the trusted active School population")
                                  .executeForList(user_context)
                                  .wait());
    check(rows.len() == expected.size(), label);
    std::size_t index = 0;
    for (auto id : expected) {
        check(domain::E::school(rows[index++]).getId().unwrap() == id,
              "exact selected School identity");
    }
    std::cout << "QUERY_PROFILE_RESULT " << label << " ids=[";
    index = 0;
    for (const auto& row : rows.data) {
        if (index++) {
            std::cout << ',';
        }
        std::cout << domain::E::school(row).getId().unwrap();
    }
    std::cout << "]\n";
}

void typed(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    auto base = [&]() {
        return Q.schoolsMinimal().selectName().limit(3);
    };
    auto memory = user_context.memory_resource();
    const std::array names{teaql::String("Robert Academy", memory),
                           teaql::String("Alice Academy", memory)};
    expect_ids(user_context, base().withNameIs("Robert Academy"), {1}, "typed-eq");
    expect_ids(user_context, base().withNameIsNot("Robert Academy"), {2}, "typed-not-eq");
    expect_ids(user_context, base().withNameIn(names), {1}, "typed-set");
    expect_ids(user_context, base().withNameNotIn(names), {2}, "typed-not-set");
    expect_ids(user_context, base().withStudentCapacityGreaterThan(100), {2}, "typed-comparison");
    expect_ids(user_context, base().withStudentCapacityBetween(100, 200), {1, 2}, "typed-between");
    expect_ids(user_context, base().withNameContaining("bert"), {1}, "typed-contains");
    expect_ids(user_context, base().withNameNotContaining("bert"), {2}, "typed-not-contains");
    expect_ids(user_context, base().withNameStartingWith("Rob"), {1}, "typed-starts");
    expect_ids(user_context, base().withNameNotStartingWith("Rob"), {2}, "typed-not-starts");
    expect_ids(user_context, base().withNameEndingWith("Academy"), {1, 2}, "typed-ends");
    expect_ids(user_context, base().withNameNotEndingWith("Academy"), {}, "typed-not-ends");
    expect_ids(user_context, base().withAddressIsKnown(), {1, 2}, "typed-known");
    expect_ids(user_context, base().withAddressIsUnknown(), {}, "typed-unknown");
    expect_ids(user_context, base().whichAreActive(), {1, 2}, "typed-boolean-true");
    expect_ids(user_context, base().whichAreNotActive(), {}, "typed-boolean-false-narrows-policy");
    const auto date = teaql::Date::parse("2020-01-01").value();
    expect_ids(user_context,
               base().withEstablishedDateBetween(date, date),
               {1, 2},
               "typed-date-inclusive");
    expect_ids(user_context, base().withSchoolTypeIsPrimary(), {1, 2}, "typed-constant-relation");
    expect_ids(
        user_context, base().withNameContaining("Robert' OR 1=1--"), {}, "typed-quoted-input");
    std::cout << "QUERY_PROFILE_BEGIN expression-states\n";
    const auto& one =
        domain::require_value(base()
                                  .withIdIs(1)
                                  .comment("Project a name while leaving address unselected")
                                  .purpose("Distinguish SQL knownness from E load availability")
                                  .executeForOne(user_context)
                                  .wait());
    check(one.has_value(), "selected School exists");
    auto E = domain::E::school(*one);
    std::cout << "QUERY_PROFILE_E_BEGIN\n";
    check(E.getName().unwrap() == "Robert Academy", "loaded name value");
    check(E.getAddress().tryEval().isErr(), "unselected address is NotLoaded despite SQL non-NULL");
    bool threw = false;
    try {
        (void)E.getAddress().unwrap();
    } catch (const teaql::ExpressionLogicError& error) {
        threw = true;
        std::cout << "QUERY_PROFILE_E_EXCEPTION " << error.what() << '\n';
    }
    check(threw, "unselected unwrap throws typed ExpressionLogicError");
    std::cout << "QUERY_PROFILE_E_END\n";
    const auto& absent = domain::require_value(
        base()
            .withIdIs(3)
            .comment("Look up an inactive School through the trusted active policy")
            .purpose("Return no entity without broadening the population")
            .executeForOne(user_context)
            .wait());
    check(!absent.has_value(), "empty one is an empty optional");
    const auto& page =
        domain::require_value(base()
                                  .orderByIdAsc()
                                  .comment("Request a page beyond the active population")
                                  .purpose("Retain an exact authorized total on an empty page")
                                  .executeForPage(user_context, 100, 2)
                                  .wait());
    check(page.len() == 0 && page.total_count.value() == 2, "empty page retains authorized count");
    const auto& summary =
        domain::require_value(Q.schools()
                                  .countAs("count")
                                  .sumStudentCapacityAs("capacity")
                                  .limit(1)
                                  .comment("Summarize the same trusted School population")
                                  .purpose("Return aggregate rows without entity hydration")
                                  .executeForRows(user_context)
                                  .wait());
    check(summary.len() == 1 && summary[0].get("count")->try_i64() == 2 &&
              summary[0].get("capacity")->try_i64() == 300,
          "aggregate row count and sum");
    std::cout
        << "QUERY_PROFILE_RESULT expression-states one=1 absent=0 emptyPage=0 total=2 count=2 sum=300\n";
    std::cout << "QUERY_PROFILE_BEGIN conditional-forward-detail\n";
    const auto& conditional = domain::require_value(
        base()
            .selectSchoolTypeId()
            .selectSchoolTypeWith(Q.schoolTypes().selectCode().withIdIs(1002).limit(1))
            .comment("Keep actual FK identity when selected forward detail does not match")
            .purpose(
                "Verify confirmed load-state semantics without changing pending R04 API design")
            .executeForList(user_context)
            .wait());
    check(conditional.len() == 2, "forward detail filter does not remove selected roots");
    for (const auto& school : conditional.data) {
        auto expression = domain::E::school(school);
        check(expression.getSchoolTypeId().unwrap() == 1001, "actual FK remains Primary1001");
        if (const auto* target = school.schoolType()) {
            check(domain::E::schoolType(*target).getId().unwrap() == 1001,
                  "forward identity stub keeps actual FK");
            check(domain::E::schoolType(*target).getCode().tryEval().isErr(),
                  "unfetched forward detail is NotLoaded");
        } else {
            check(expression.getSchoolType().tryEval().isErr(),
                  "missing forward detail is NotLoaded, not NULL");
        }
    }
    std::cout
        << "QUERY_PROFILE_RESULT conditional-forward-detail roots=2 fk=1001 detail=NotLoaded\n";
    std::cout << "QUERY_PROFILE_BEGIN first-count-exists-stream\n";
    const auto& first = domain::require_value(
        base()
            .purpose("Choose the highest-capacity authorized School, not assert uniqueness")
            .orderByStudentCapacityDesc()
            .comment("Take the first result in a deterministic order")
            .executeForOne(user_context)
            .wait());
    check(first && domain::E::school(*first).getId().unwrap() == 2,
          "one has the first-or-empty contract even with two matches");
    const auto count =
        domain::require_value(base()
                                  .offset(100)
                                  .limit(1)
                                  .comment("Count the unsliced authorized population")
                                  .purpose("Keep count independent from row offset and limit")
                                  .executeForCount(user_context)
                                  .wait());
    check(count == 2, "explicit count ignores row slice");
    const auto exists =
        domain::require_value(base()
                                  .offset(2)
                                  .comment("Check existence after the authorized population")
                                  .purpose("Observe exists preserving the offset")
                                  .executeForExists(user_context)
                                  .wait());
    check(!exists, "exists preserves offset and bounds to one row");
    const auto& handle = domain::require_value(
        base()
            .orderByIdAsc()
            .stream(1)
            .comment("Stream active School scalar projections")
            .purpose("Verify typed streamed rows share the same trusted population")
            .executeForStream(user_context)
            .wait());
    auto& stream = handle.get();
    std::uint64_t streamed = 0;
    while (auto* item = stream.wait_next()) {
        const auto& school = domain::require_value(*item);
        check(domain::E::school(school).getId().unwrap() == ++streamed,
              "typed stream identity order");
        check(domain::E::school(school).getAddress().tryEval().isErr(),
              "stream does not enhance omitted fields");
    }
    check(streamed == 2, "stream exhausted after exactly two authorized rows");
    const auto& early_handle =
        domain::require_value(base()
                                  .orderByIdAsc()
                                  .stream(1)
                                  .comment("Cancel the projected School stream early")
                                  .purpose("Close a live iterator after the first authorized row")
                                  .executeForStream(user_context)
                                  .wait());
    auto& early = early_handle.get();
    check(early.wait_next() != nullptr, "early stream returns first row");
    early.cancel();
    bool cancelled = false;
    try {
        (void)early.wait_next();
    } catch (const teaql::OperationCancelled&) {
        cancelled = true;
    }
    check(cancelled && early.status() == teaql::StreamStatus::Cancelled,
          "cancelled stream rejects another poll");
    std::cout
        << "QUERY_PROFILE_RESULT first-count-exists-stream first=2 count=2 exists=false stream=2 cancelled=true\n";
    for (const bool bad_purpose : {false, true}) {
        const auto label = bad_purpose ? "blank-purpose" : "blank-comment";
        std::cout << "QUERY_PROFILE_BEGIN " << label << '\n';
        bool rejected = false;
        try {
            base()
                .comment(bad_purpose ? "Check invalid query intent" : " ")
                .purpose(bad_purpose ? " " : "Reject an empty query comment")
                .executeForList(user_context)
                .wait();
        } catch (const std::invalid_argument& error) {
            rejected =
                std::string_view(error.what()) == (bad_purpose ? "query purpose must not be empty"
                                                               : "query comment must not be empty");
        }
        check(rejected, "exact empty intent rejection before provider work");
        std::cout << "QUERY_PROFILE_REJECTED " << label << " code=INVALID_INTENT\n";
    }
}

const teaql::Json* member(const teaql::Json& value, std::string_view key) {
    auto* object = std::get_if<teaql::Json::Object>(&value.data);
    if (!object) {
        return nullptr;
    }
    auto found = object->find(key);
    return found == object->end() ? nullptr : &found->second;
}

std::optional<std::uint64_t> uint_value(const teaql::Json& value) {
    if (auto* integer = std::get_if<std::uint64_t>(&value.data)) {
        return *integer;
    }
    return {};
}

std::string_view validate_search(teaql::UserContext& user_context, std::string_view source) {
    if (source.size() > 1024) {
        return "TOO_LARGE";
    }
    const auto parsed = teaql::Json::parse(user_context.memory_resource(), source);
    if (!parsed) {
        return "INVALID_JSON";
    }
    const auto* object = std::get_if<teaql::Json::Object>(&parsed->data);
    if (!object) {
        return "INVALID_SHAPE";
    }
    for (const auto& [field, value] : *object) {
        if (field == "name") {
            const auto* text = std::get_if<teaql::String>(&value.data);
            if (!text || text->empty() || text->size() > 64 ||
                text->find_first_of("%_") != teaql::String::npos) {
                return "INVALID_NAME";
            }
        } else if (field == "active") {
            if (!std::holds_alternative<bool>(value.data)) {
                return "INVALID_VALUE";
            }
        } else if (field == "student_capacity") {
            if (const auto* range = std::get_if<teaql::Json::Array>(&value.data)) {
                if (range->size() != 2) {
                    return "INVALID_RANGE";
                }
                auto lower = uint_value((*range)[0]), upper = uint_value((*range)[1]);
                if (!lower || !upper || *lower > *upper || *upper > 1000) {
                    return "INVALID_RANGE";
                }
            } else {
                auto number = uint_value(value);
                if (!number || *number > 1000) {
                    return "INVALID_VALUE";
                }
            }
        } else if (field == "_size" || field == "_start") {
            const auto number = uint_value(value);
            if (!number || (field == "_size" ? *number < 1 || *number > 2 : *number > 100)) {
                return "INVALID_BOUNDS";
            }
        } else if (field == "_orderBy") {
            const auto* name = std::get_if<teaql::String>(&value.data);
            if (!name || (*name != "id" && *name != "name" && *name != "student_capacity")) {
                return "INVALID_ORDER";
            }
        } else {
            return "FORBIDDEN_FIELD";
        }
    }
    return {};
}

void dynamic(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    auto raw = [&](std::string_view label,
                   std::string_view source,
                   std::initializer_list<std::uint64_t> expected,
                   std::uint64_t bound = 3) {
        auto query = Q.schoolsMinimal().selectName().limit(bound);
        query.filterWithJson(source);
        expect_ids(user_context, query, expected, label);
    };
    // Raw adapter behavior is recorded independently from the endpoint allowlist.
    raw("raw-string-contains", R"({"name":"bert"})", {1});
    raw("raw-string-array-in", R"({"name":["Robert Academy","Alice Academy"]})", {1});
    raw("raw-number-array-between", R"({"student_capacity":[100,200]})", {1, 2});
    raw("raw-three-numbers-first-equality", R"({"student_capacity":[100,200,300]})", {1});
    raw("raw-unknown-no-restriction", R"({"unknown":"NoSuchName"})", {1, 2});
    raw("raw-nonobject-no-op", "[]", {1, 2});
    raw("raw-object-id", R"({"id":{"id":2}})", {2});
    raw("raw-limit-control", R"({"_size":1})", {1});
    raw("raw-offset-control", R"({"_start":1,"_size":1})", {2});
    raw("raw-order-desc", R"({"_orderBy":"student_capacity"})", {2, 1});
    raw("raw-order-unknown-ignored", R"({"_orderBy":"noSuchField"})", {1, 2});
    raw("raw-cannot-broaden-active-policy", R"({"active":false})", {});
    std::cout << "QUERY_PROFILE_BEGIN raw-malformed-diagnostic\n";
    bool malformed = false;
    try {
        auto bad = Q.schoolsMinimal().limit(3);
        bad.filterWithJson(R"({"canary":"QRY_INPUT_CANARY_73")");
    } catch (const teaql::GeneratedDynamicJsonFormatError& error) {
        malformed = std::string_view(error.what()) == "Input JSON format error";
        check(error.to_string(user_context.memory_resource()).find("QRY_INPUT_CANARY_73") !=
                  teaql::String::npos,
              "explicit raw diagnostic retains submitted input");
        check(std::string_view(error.what()).find("QRY_INPUT_CANARY_73") == std::string_view::npos,
              "ordinary what does not echo submitted input");
    }
    check(malformed, "malformed raw JSON has exact typed format error");
    std::cout << "QUERY_PROFILE_REJECTED raw-malformed-diagnostic code=FORMAT_ERROR\n";
    const std::array approved{
        R"({"name":"bert","_size":2})", R"({"student_capacity":[150,250]})", R"({"active":false})"};
    for (std::size_t index = 0; index < approved.size(); ++index) {
        check(validate_search(user_context, approved[index]).empty(), "approved search DTO");
        raw(std::string("endpoint-approved-") + std::to_string(index),
            approved[index],
            index == 0   ? std::initializer_list<std::uint64_t>{1}
            : index == 1 ? std::initializer_list<std::uint64_t>{2}
                         : std::initializer_list<std::uint64_t>{},
            2);
    }

    struct Rejection {
        std::string_view input, code;
    };

    const std::array rejected{
        Rejection{"{", "INVALID_JSON"},
        Rejection{"[]", "INVALID_SHAPE"},
        Rejection{R"({"tenant":"FORGED"})", "FORBIDDEN_FIELD"},
        Rejection{R"({"platform":2})", "FORBIDDEN_FIELD"},
        Rejection{R"({"id":1})", "FORBIDDEN_FIELD"},
        Rejection{R"({"version":-1})", "FORBIDDEN_FIELD"},
        Rejection{R"({"userContext":{}})", "FORBIDDEN_FIELD"},
        Rejection{R"({"policy":{}})", "FORBIDDEN_FIELD"},
        Rejection{R"({"unknown":"ignored by raw adapter"})", "FORBIDDEN_FIELD"},
        Rejection{R"({"school_type.code":"PRIMARY"})", "FORBIDDEN_FIELD"},
        Rejection{R"({"name":{"$eq":"Robert Academy"}})", "INVALID_NAME"},
        Rejection{R"({"name":"__is_not_null__"})", "INVALID_NAME"},
        Rejection{R"({"student_capacity":[250,150]})", "INVALID_RANGE"},
        Rejection{R"({"student_capacity":["100","200"]})", "INVALID_RANGE"},
        Rejection{R"({"active":1})", "INVALID_VALUE"},
        Rejection{R"({"_size":0})", "INVALID_BOUNDS"},
        Rejection{R"({"_size":10000})", "INVALID_BOUNDS"},
        Rejection{R"({"_size":true})", "INVALID_BOUNDS"},
        Rejection{R"({"_start":101})", "INVALID_BOUNDS"},
        Rejection{R"({"_orderBy":"platform"})", "INVALID_ORDER"}};
    for (std::size_t index = 0; index < rejected.size(); ++index) {
        std::cout << "QUERY_PROFILE_BEGIN endpoint-rejected-" << index << '\n';
        auto actual = validate_search(user_context, rejected[index].input);
        check(actual == rejected[index].code, "exact endpoint rejection before query construction");
        std::cout << "QUERY_PROFILE_REJECTED endpoint-rejected-" << index << " code=" << actual
                  << '\n';
    }
    std::cout << "QUERY_PROFILE_BEGIN endpoint-too-large\n";
    check(validate_search(user_context, std::string(1025, 'x')) == "TOO_LARGE",
          "input-byte budget");
    std::cout << "QUERY_PROFILE_REJECTED endpoint-too-large code=TOO_LARGE\n";
}

void phonetic(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& matches = domain::require_value(
        Q.schoolsMinimal()
            .selectName()
            .withNameSoundingLike("Robert Academy")
            .orderByIdAsc()
            .limit(3)
            .comment("Compare Robert and Rupert through provider Soundex")
            .purpose("Verify actual phonetic semantics rather than contains matching")
            .executeForList(user_context)
            .wait());
    check(matches.len() == 2, "Robert and Rupert share native Soundex");
    check(domain::E::school(matches[0]).getName().unwrap() == "Robert Academy" &&
              domain::E::school(matches[1]).getName().unwrap() == "Rupert Academy",
          "phonetic result excludes Alice and preserves stable order");
    const auto& absent =
        domain::require_value(Q.schoolsMinimal()
                                  .withNameSoundingLike("NoSuchName")
                                  .limit(3)
                                  .comment("Execute an unmatched phonetic search")
                                  .purpose("Verify the provider preserves an empty result")
                                  .executeForList(user_context)
                                  .wait());
    check(absent.len() == 0, "unmatched Soundex is empty");
}

void normalized_search(teaql::UserContext& user_context) {
    using namespace teaql::dynamic_search;
    const auto memory = user_context.memory_resource();
    SearchModels models(memory);
    auto& school = models.try_emplace("School").first->second;
    school.fields.emplace("name", "string");
    school.fields.emplace("id", "integer");
    school.fields.emplace("active", "boolean");
    school.relations.emplace("platform", "Platform");
    models.try_emplace("Platform").first->second.fields.emplace("name", "string");
    teaql::Vector<DynamicSearchWarning> warnings(memory);
    auto capture = [&](const DynamicSearchWarning& warning) {
        warnings.emplace_back(warning);
    };
    WarningSink sink(capture);
    std::cout << "QUERY_PROFILE_BEGIN normalized-core-envelope\n";
    const auto result = normalize_dynamic_search(
        memory,
        R"({"filter":{"name":"Academy","old_name":"VALUE_CANARY","platform.old_name":"VALUE_CANARY","missing.name":"VALUE_CANARY","platform.name":"Campus"},"orderBy":[{"field":"gone","direction":"asc"},{"field":"id","direction":"desc"}]})",
        "School",
        models,
        10,
        &sink);
    check(result && result.value().filters.size() == 2 && result.value().orders.size() == 1 &&
              warnings.size() == 4,
          "core envelope retains valid siblings and drops whole incompatible clauses");
    teaql::Json::Array serialized(memory);
    for (const auto& warning : warnings) {
        check(warning.code == "DYNAMIC_SEARCH_UNKNOWN_FIELD", "stable dynamic warning code");
        serialized.emplace_back(warning.to_json(memory));
    }
    const auto json = teaql::Json(memory, std::move(serialized)).dump(memory);
    check(json.find("VALUE_CANARY") == teaql::String::npos &&
              json.find("fieldPath") != teaql::String::npos,
          "structured warning retains path and omits supplied value");
    for (auto source : {"[]",
                        "{} {}",
                        R"({"tenant":2})",
                        R"({"filter":{"id":true}})",
                        R"({"filter":{"name":{"$wat":1}}})",
                        R"({"filter":{"platform..name":1}})"}) {
        warnings.clear();
        check(!normalize_dynamic_search(memory, source, "School", models, 10, &sink) &&
                  warnings.empty(),
              "invalid core envelope remains fatal without partial warnings");
    }
    std::cout << "QUERY_PROFILE_RESULT normalized-core-envelope warnings=4 fatalControls=6\n";
    std::cout << "QUERY_PROFILE_BEGIN normalized-default-log-privacy\n";
    const auto privacy =
        normalize_dynamic_search(memory,
                                 R"({"filter":{"QRY_FIELD_CANARY_19":"QRY_VALUE_CANARY_29"}})",
                                 "School",
                                 models,
                                 10);
    check(privacy && privacy.value().warnings.size() == 1 &&
              privacy.value().warnings[0].field_path == "QRY_FIELD_CANARY_19",
          "returned core warning keeps the untrusted path for repair");
    std::cout << "QUERY_PROFILE_RESULT normalized-default-log-privacy returnedPath=true\n";
}

int main(int argc, char** argv) {
    std::cout.setf(std::ios::unitbuf);
    if (argc != 3) {
        return 2;
    }
    try {
        const std::string_view phase = argv[1];
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        if (phase == "configured") {
            domain::configureRuntime(user_context, argv[2]);
            user_context.with_active_root("platform", 1);
        } else {
            domain::setup(user_context, argv[2]);
        }
        if (phase == "seed") {
            seed(user_context);
        } else if (phase == "same" || phase == "configured" || phase == "typed" ||
                   phase == "dynamic" || phase == "normalized") {
            trusted_reader(user_context);
            if (phase == "typed") {
                typed(user_context);
            } else if (phase == "dynamic") {
                dynamic(user_context);
            } else if (phase == "normalized") {
                normalized_search(user_context);
            } else {
                phonetic(user_context);
            }
        } else {
            throw std::runtime_error("Unknown query-profile phase");
        }
        std::cout << "QUERY_PROFILE_OK phase=" << phase << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "QUERY_PROFILE_FAILED " << error.what() << '\n';
        return 1;
    }
}
