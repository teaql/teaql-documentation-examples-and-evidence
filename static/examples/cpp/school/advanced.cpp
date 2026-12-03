#include <school_management_service.hpp>
#include <teaql/runtime/i18n.hpp>
#include <array>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iterator>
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

std::int64_t integer(const teaql::CompactRow& row, std::string_view alias) {
    const auto* value = row.get(alias);
    if (!value || !value->try_i64()) {
        throw std::runtime_error("Missing integer aggregate: " + std::string(alias));
    }
    return *value->try_i64();
}

void statistics(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& grouped =
        domain::require_value(Q.schools()
                                  .groupBySchoolType()
                                  .sumStudentCapacityAs("capacity")
                                  .countAs("schools")
                                  .orderBySchoolTypeIdAsc()
                                  .limit(10)
                                  .comment("Group all live schools by their type")
                                  .purpose("Verify exact group counts and capacity totals")
                                  .executeForRows(user_context)
                                  .wait());
    check(grouped.len() == 2, "two School type groups");
    check(integer(grouped[0], "schools") == 3 && integer(grouped[0], "capacity") == 1600,
          "Primary count and capacity");
    check(integer(grouped[1], "schools") == 2 && integer(grouped[1], "capacity") == 1700,
          "Secondary count and capacity");
    const auto& types = domain::require_value(
        Q.schoolTypes()
            .selectCode()
            .countSchoolsAs("schools")
            .sumStudentCapacityOfSchoolsAs("capacity", Q.schools())
            .selectSchoolListWith(Q.schools()
                                      .selectName()
                                      .selectStudentCapacity()
                                      .orderByStudentCapacityDesc()
                                      .orderByIdAsc()
                                      .limit(1))
            .orderByIdAsc()
            .limit(10)
            .comment("Load statistics and the largest school for each type")
            .purpose("Verify per-parent Top-N and relation statistics together")
            .executeForRows(user_context)
            .wait());
    check(types.len() == 2, "two parents retain relation statistics");
    check(integer(types[0], "schools") == 3 && integer(types[1], "schools") == 2,
          "relation counts preserve each parent population");
    check(integer(types[0], "capacity") == 1600 && integer(types[1], "capacity") == 1700,
          "relation capacity sums");
}

void facets(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    for (bool include_all : {true, false}) {
        auto child = Q.schoolTypes()
                         .selectCode()
                         .countSchoolsAs("matching")
                         .orderByIdAsc()
                         .comment("Count matching schools for each facet type");
        const auto& rows = domain::require_value(
            Q.schools()
                .selectName()
                .withSchoolTypeIsPrimary()
                .withStudentCapacityGreaterThan(600)
                .limit(1)
                .facetBySchoolTypeAsWithOptions("types", child, include_all)
                .comment("Load the first visible school and its complete type facets")
                .purpose("Compare include-all and matched-only facet populations")
                .executeForList(user_context)
                .wait());
        check(rows.len() == 1, "facet row filter retained");
        const auto* buckets = rows.facet("types");
        check(buckets && buckets->len() == (include_all ? 2 : 1),
              include_all ? "include-all retains empty bucket" : "matched-only omits empty bucket");
        check(integer((*buckets)[0], "matching") == 1, "facet counts use outer business filter");
        if (include_all) {
            check(integer((*buckets)[1], "matching") == 0,
                  "unmatched facet count is explicit zero");
        }
    }
    const auto& empty =
        domain::require_value(Q.schoolTypes()
                                  .selectCode()
                                  .selectSchoolListWith(Q.schools().selectName().limit(0))
                                  .orderByIdAsc()
                                  .limit(10)
                                  .comment("Select a loaded empty child view for both parents")
                                  .purpose("Distinguish an empty selected relation from NotLoaded")
                                  .executeForList(user_context)
                                  .wait());
    check(empty.len() == 2, "zero child limit retains parents");
    for (const auto& parent : empty.data) {
        check(domain::E::schoolType(parent).getSchoolList().size().unwrap() == 0,
              "zero limit is a loaded empty relation");
    }
}

void streams(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& handle = domain::require_value(
        Q.schoolsMinimal()
            .orderByIdAsc()
            .limit(10)
            .stream(2)
            .comment("Stream the five fixture School identities in bounded chunks")
            .purpose("Verify row delivery without relation enhancement")
            .executeForStream(user_context)
            .wait());
    auto& stream = handle.get();
    std::size_t count = 0;
    while (auto* item = stream.wait_next()) {
        const auto& entity = domain::require_value(*item);
        check(domain::E::school(entity).getId().unwrap() == ++count, "stream ID sequence");
    }
    check(count == 5, "stream exhausted after five rows");
    const auto& early_handle =
        domain::require_value(Q.schoolsMinimal()
                                  .orderByIdAsc()
                                  .limit(10)
                                  .stream(2)
                                  .comment("Stop a bounded School stream after its first row")
                                  .purpose("Verify explicit early cancellation")
                                  .executeForStream(user_context)
                                  .wait());
    auto& early = early_handle.get();
    check(early.wait_next() != nullptr, "early stream delivers first row");
    early.cancel();
    check(early.status() == teaql::StreamStatus::Cancelled, "stream enters Cancelled state");
    bool cancelled_rejected = false;
    try {
        (void)early.wait_next();
    } catch (const teaql::OperationCancelled&) {
        cancelled_rejected = true;
    }
    check(cancelled_rejected, "cancelled stream refuses further polling");
}

void binding(teaql::UserContext& user_context, teaql::UserContext& other_context) {
    auto Q = user_context.queries<domain::query_factory>();
    auto request = Q.schools()
                       .selectName()
                       .orderByIdAsc()
                       .limit(10)
                       .comment("Read schools from their explicitly bound Context")
                       .purpose("Verify foreign execution rejection and destination copying");
    bool rejected = false;
    try {
        (void)domain::require_value(request.executeForList(other_context).wait());
    } catch (const teaql::ReferenceError& error) {
        std::cout << "FOREIGN_CONTEXT " << error.what() << '\n';
        rejected = error.kind() == teaql::ReferenceError::Kind::ForeignContext;
    }
    check(rejected, "foreign Context execution rejected");
    auto copied = request.copyTo(other_context);
    const auto& rows = domain::require_value(copied.executeForList(other_context).wait());
    check(rows.len() == 5, "explicit destination query copy executes");
}

void serialization(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& projected =
        domain::require_value(Q.schoolsMinimal()
                                  .selectName()
                                  .withIdIs(1)
                                  .limit(1)
                                  .comment("Load a partial School for codec roundtrip")
                                  .purpose("Preserve explicit loaded state through JSON")
                                  .executeForOne(user_context)
                                  .wait());
    check(projected.has_value(), "serialization target exists");
    auto& presentation = user_context.make<domain::School>(*projected);
    presentation.updateName("TeaQL 校园 🌱");
    auto encoded =
        user_context.encode_entity_json(presentation, domain::generatedJsonFieldNamingProfile());
    check(bool(encoded), "partial School encodes");
    auto decoded = user_context.decode_entity_json<domain::School>(
        encoded.value(), domain::generatedJsonFieldNamingProfile());
    check(bool(decoded), "partial School decodes");
    check(domain::E::school(decoded.value()).getName().unwrap() == "TeaQL 校园 🌱",
          "Unicode JSON roundtrip");
    check(domain::E::school(decoded.value()).getAddress().tryEval().isErr(),
          "JSON preserves NotLoaded");
    auto unknown = user_context.decode_entity_json<domain::School>(
        R"({"unknown":"x"})", domain::generatedJsonFieldNamingProfile());
    check(!unknown, "unknown JSON field rejected");
    auto numeric_id = user_context.decode_entity_json<domain::School>(
        R"({"id":1})", domain::generatedJsonFieldNamingProfile());
    check(bool(numeric_id) && domain::E::school(numeric_id.value()).getId().unwrap() == 1,
          "JavaScript-safe numeric ID input accepted");
    auto safe_id = user_context.decode_entity_json<domain::School>(
        R"({"id":9007199254740991})", domain::generatedJsonFieldNamingProfile());
    check(bool(safe_id), "safe numeric ID boundary accepted");
    auto unsafe_id = user_context.decode_entity_json<domain::School>(
        R"({"id":9007199254740992})", domain::generatedJsonFieldNamingProfile());
    check(!unsafe_id, "unsafe numeric ID rejected");
    auto full_id = user_context.decode_entity_json<domain::School>(
        R"({"id":"18446744073709551615"})", domain::generatedJsonFieldNamingProfile());
    check(bool(full_id) && domain::E::school(full_id.value()).getId().unwrap() == UINT64_MAX,
          "full-width ID string decodes exactly");
    auto overflow_id = user_context.decode_entity_json<domain::School>(
        R"({"id":"18446744073709551616"})", domain::generatedJsonFieldNamingProfile());
    check(!overflow_id, "overflowing ID string rejected");
    auto version_value = user_context.decode_entity_json<domain::School>(
        R"({"version":"9223372036854775807"})", domain::generatedJsonFieldNamingProfile());
    check(bool(version_value) &&
              domain::E::school(version_value.value()).getVersion().unwrap() == INT64_MAX,
          "full-width version string decodes exactly");
    auto integer_value = user_context.decode_entity_json<domain::School>(
        R"({"studentCapacity":2147483647})", domain::generatedJsonFieldNamingProfile());
    check(bool(integer_value) &&
              domain::E::school(integer_value.value()).getStudentCapacity().unwrap() == INT32_MAX,
          "logical Integer maximum decodes exactly");
    auto integer_overflow = user_context.decode_entity_json<domain::School>(
        R"({"studentCapacity":2147483648})", domain::generatedJsonFieldNamingProfile());
    check(!integer_overflow, "logical Integer overflow rejected");
    auto integer_string = user_context.decode_entity_json<domain::School>(
        R"({"studentCapacity":"1"})", domain::generatedJsonFieldNamingProfile());
    check(!integer_string, "logical Integer rejects string coercion");
}

void localization(teaql::UserContext& user_context, const char* filename) {
    std::ifstream input(filename);
    if (!input) {
        throw std::runtime_error("Cannot read generated application catalog");
    }
    std::string source((std::istreambuf_iterator<char>(input)), std::istreambuf_iterator<char>());
    auto parsed = teaql::I18nCatalog::from_json(user_context.memory_resource(), source);
    check(bool(parsed), "application catalog parses");
    auto catalog = user_context.make_ref<teaql::I18nCatalog>(std::move(parsed).value());
    user_context.set_i18n_catalog(catalog);
    check(bool(user_context.set_locale_code("fr")), "French locale selected");
    check(user_context.language() == teaql::Language::French, "active language is French");
    const auto& installed = user_context.get(catalog);
    check(installed.message(user_context.memory_resource(),
                            user_context.language(),
                            "documentation.unknown") == "documentation.unknown",
          "missing translation falls back to stable key");
    auto unsupported = user_context.set_locale_code("zz");
    check(!unsupported &&
              unsupported.error().kind() == teaql::RuntimeError::Kind::UnsupportedLocale,
          "unsupported locale reports typed error");
    check(user_context.language() == teaql::Language::French,
          "unsupported locale preserves active language");
}

struct ResourceWitness {
    int& destroyed;

    explicit ResourceWitness(int& counter) : destroyed(counter) {}

    ~ResourceWitness() {
        ++destroyed;
    }
};

void cleanup(teaql::GlobalContext& global) {
    int destroyed = 0;
    {
        auto owner = global.make_user_context();
        owner->make_resource<ResourceWitness>(destroyed);
        auto value = owner->make_ref<int>(42);
        check(destroyed == 0, "native resource remains live within Context");
        owner->close();
        check(destroyed == 1, "explicit close destroys native resource once");
        bool closed_rejected = false;
        try {
            (void)owner->get(value);
        } catch (const teaql::ReferenceError& error) {
            closed_rejected = error.kind() == teaql::ReferenceError::Kind::Closed;
        }
        check(closed_rejected, "closed Context refuses reference resolution");
    }
    check(destroyed == 1, "owner destruction does not double destroy native resource");
}

int main(int argc, char** argv) {
    try {
        if (argc != 3) {
            throw std::invalid_argument("usage: teaql_school_advanced DATABASE_PATH CATALOG_PATH");
        }
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto other_owner = global.make_user_context();
        domain::setup(*owner, argv[1]);
        domain::setup(*other_owner, argv[1]);
        statistics(*owner);
        facets(*owner);
        streams(*owner);
        binding(*owner, *other_owner);
        serialization(*owner);
        localization(*owner, argv[2]);
        cleanup(global);
        std::cout << "SCHOOL_CPP_ADVANCED_OK\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_ADVANCED_FAILED " << error.what() << '\n';
        return 1;
    }
}
