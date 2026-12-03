#include <scalar_type_conformance_service.hpp>
#include <array>
#include <concepts>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iterator>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <type_traits>
#include <utility>

namespace domain = scalar_type_conformance_service;
using Probe = domain::ScalarTypeProbe;

static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().id())>, std::uint64_t>);
static_assert(std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().version())>,
                           std::int64_t>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredString())>,
                 teaql::String>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalString())>,
                 std::optional<teaql::String>>);
static_assert(std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().largeText())>,
                           std::optional<teaql::String>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredBoolean())>,
                 bool>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalBoolean())>,
                 std::optional<bool>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredInteger())>,
                 std::int64_t>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalInteger())>,
                 std::optional<std::int64_t>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredLong())>,
                 std::int64_t>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalLong())>,
                 std::optional<std::int64_t>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredDecimal())>,
                 teaql::Decimal>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalDecimal())>,
                 std::optional<teaql::Decimal>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredFloat())>,
                 float>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalFloat())>,
                 std::optional<float>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredDouble())>,
                 double>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalDouble())>,
                 std::optional<double>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredDate())>,
                 teaql::Date>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalDate())>,
                 std::optional<teaql::Date>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredTime())>,
                 teaql::String>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalTime())>,
                 std::optional<teaql::String>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredDatetime())>,
                 teaql::Timestamp>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalDatetime())>,
                 std::optional<teaql::Timestamp>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().requiredJson())>,
                 std::optional<teaql::Json>>);
static_assert(
    std::same_as<std::remove_cvref_t<decltype(std::declval<const Probe&>().optionalJson())>,
                 std::optional<teaql::Json>>);

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

std::string read_file(const char* filename) {
    std::ifstream input(filename);
    if (!input) {
        throw std::runtime_error("Cannot read explicit fixture");
    }
    return std::string(std::istreambuf_iterator<char>(input), {});
}

const teaql::Json& member(const teaql::Json& value, std::string_view key) {
    const auto& object = std::get<teaql::Json::Object>(value.data);
    auto found = object.find(key);
    if (found == object.end()) {
        throw std::runtime_error("Missing fixture member");
    }
    return found->second;
}

void wire_cases(teaql::UserContext& user_context, const teaql::Json& fixture) {
    for (const auto& item : std::get<teaql::Json::Array>(member(fixture, "cases").data)) {
        const auto& id = std::get<teaql::String>(member(item, "id").data);
        const auto& payload = std::get<teaql::String>(member(item, "payload").data);
        const auto accepted = std::get<bool>(member(item, "accepted").data);
        auto result = user_context.decode_entity_json<Probe>(
            payload, domain::generatedJsonFieldNamingProfile());
        std::cout << "WIRE " << id << " accepted=" << bool(result);
        if (!result) {
            std::cout << " code=" << result.error().code;
        }
        std::cout << '\n';
        check(bool(result) == accepted, id);
    }
}

void complete_roundtrip(teaql::UserContext& user_context, const teaql::Json& fixture) {
    const auto& payload = std::get<teaql::String>(member(fixture, "fullPayload").data);
    auto decoded =
        user_context.decode_entity_json<Probe>(payload, domain::generatedJsonFieldNamingProfile());
    check(bool(decoded), "complete scalar payload decodes");
    auto encoded =
        user_context.encode_entity_json(decoded.value(), domain::generatedJsonFieldNamingProfile());
    check(bool(encoded), "complete scalar payload encodes");
    auto expected = teaql::Json::parse(user_context.memory_resource(), payload);
    auto actual = teaql::Json::parse(user_context.memory_resource(), encoded.value());
    check(actual && expected && *actual == *expected,
          "complete scalar JSON roundtrip preserves exact values and NULL");
    std::cout << "ROUNDTRIP " << encoded.value() << '\n';
    auto E = domain::E::scalarTypeProbe(decoded.value());
    check(E.getRequiredDecimal().unwrap().to_string(user_context.memory_resource()) ==
              "12345678901234567890.12345678",
          "Decimal retains exact coefficient and scale");
    check(E.getRequiredTime().unwrap() == "23:59:59.123456789",
          "time string retains nanosecond precision");
    check(E.getRequiredLong().unwrap() == INT64_MAX && E.getOptionalLong().unwrap() == INT64_MIN,
          "signed Long extremes remain exact native values");
    auto omitted =
        user_context.decode_entity_json<Probe>("{}", domain::generatedJsonFieldNamingProfile());
    check(bool(omitted) &&
              domain::E::scalarTypeProbe(omitted.value()).getOptionalLong().tryEval().isErr(),
          "omitted nullable Long remains NotLoaded");
}

void persist(teaql::UserContext& user_context, const teaql::Json& fixture, bool seed) {
    auto Q = user_context.queries<domain::query_factory>();
    if (seed) {
        const auto& payload = std::get<teaql::String>(member(fixture, "fullPayload").data);
        auto parsed = user_context.decode_entity_json<Probe>(
            payload, domain::generatedJsonFieldNamingProfile());
        check(bool(parsed), "explicit writable-field source decodes");
        const auto& input = parsed.value();
        auto& entity =
            Q.scalarTypeProbes()
                .comment("Allocate one synthetic scalar fixture")
                .purpose("Verify native carrier persistence through the audited application path")
                .newEntity(user_context);
        entity.updateTypePlatformId(1);
        entity.updateRequiredString(input.requiredString());
        entity.updateOptionalString(input.optionalString());
        entity.updateLargeText(input.largeText());
        entity.updateRequiredBoolean(input.requiredBoolean());
        entity.updateOptionalBoolean(input.optionalBoolean());
        entity.updateRequiredInteger(input.requiredInteger());
        entity.updateOptionalInteger(input.optionalInteger());
        entity.updateRequiredLong(input.requiredLong());
        entity.updateOptionalLong(input.optionalLong());
        entity.updateRequiredDecimal(input.requiredDecimal());
        entity.updateOptionalDecimal(input.optionalDecimal());
        entity.updateRequiredFloat(input.requiredFloat());
        entity.updateOptionalFloat(input.optionalFloat());
        entity.updateRequiredDouble(input.requiredDouble());
        entity.updateOptionalDouble(input.optionalDouble());
        entity.updateRequiredDate(input.requiredDate());
        entity.updateOptionalDate(input.optionalDate());
        entity.updateRequiredTime(input.requiredTime());
        entity.updateOptionalTime(input.optionalTime());
        entity.updateRequiredDatetime(input.requiredDatetime());
        entity.updateOptionalDatetime(input.optionalDatetime());
        entity.updateRequiredJson(input.requiredJson());
        entity.updateOptionalJson(input.optionalJson());
        const auto& saved = domain::require_value(
            domain::AuditedSaveExt<Probe>::save(
                std::move(entity).audit_as(
                    "Create synthetic scalar fixture through the explicit writable-field allow-list"),
                user_context)
                .wait());
        check(domain::E::scalarTypeProbe(saved).getVersion().unwrap() == 1,
              "audited scalar create returns authoritative version one");
    }
    const auto& rows = domain::require_value(
        Q.scalarTypeProbes()
            .selectSelfFields()
            .orderByIdAsc()
            .limit(2)
            .comment("Read the complete synthetic scalar fixture")
            .purpose("Verify exact persisted scalar values in a separate process")
            .executeForList(user_context)
            .wait());
    check(rows.len() == 1, "one persisted scalar probe");
    auto E = domain::E::scalarTypeProbe(rows[0]);
    check(E.getRequiredDecimal().unwrap().to_string(user_context.memory_resource()) ==
              "12345678901234567890.12345678",
          "SQLite readback retains exact Decimal text value");
    check(E.getRequiredTime().unwrap() == "23:59:59.123456789",
          "SQLite readback retains time nanoseconds");
    check(E.getRequiredLong().unwrap() == INT64_MAX && E.getOptionalLong().unwrap() == INT64_MIN,
          "SQLite readback retains signed Long extremes");
    auto encoded =
        user_context.encode_entity_json(rows[0], domain::generatedJsonFieldNamingProfile());
    check(bool(encoded), "persisted scalar record encodes with generated metadata");
    std::cout << "PERSISTED " << encoded.value() << '\n';
}

void sqlite_identity_bounds(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    for (const auto id : std::array<std::uint64_t, 3>{
             std::uint64_t(INT64_MAX), std::uint64_t(INT64_MAX) + 1, UINT64_MAX}) {
        const auto& result =
            Q.scalarTypeProbes()
                .withIdIs(id)
                .limit(1)
                .comment("Probe SQLite identity parameter bounds without changing business state")
                .purpose(
                    "Distinguish full-width wire representation from the provider signed binding range")
                .executeForList(user_context)
                .wait();
        if (id == std::uint64_t(INT64_MAX)) {
            check(result && result.value().is_empty(),
                  "SQLite accepts the signed maximum identity parameter");
        } else {
            using QueryError = std::remove_cvref_t<decltype(result.error())>;
            if (!result) {
                std::cout << "IDENTITY_BIND_ERROR "
                          << result.error().to_string(user_context.memory_resource()) << '\n';
            }
            check(!result && result.error().kind() == QueryError::Kind::Runtime,
                  "oversized identity retains the data-service Runtime category");
            const auto& runtime_error = result.error().runtime_error();
            check(runtime_error.kind() == teaql::RuntimeError::Kind::Graph,
                  "generated Q preserves the nested Graph envelope for oversized identity");
            const auto message = runtime_error.to_string(user_context.memory_resource());
            check(message.find("exceeds i64 range") != teaql::String::npos,
                  "oversized SQLite identity retains the provider bind cause");
            std::cout << "IDENTITY_BIND_REJECT " << id << " " << message << '\n';
        }
    }
}

void inherited_view(teaql::UserContext& user_context, const teaql::Json& fixture) {
    const auto& payload = std::get<teaql::String>(member(fixture, "fullPayload").data);
    auto decoded =
        user_context.decode_entity_json<Probe>(payload, domain::generatedJsonFieldNamingProfile());
    check(bool(decoded), "inheritance source decodes");
    auto raw = std::move(decoded.value()).into_json(user_context.memory_resource());
    auto& object = std::get<teaql::Json::Object>(raw.data);
    object.insert_or_assign(
        teaql::String("_type_", user_context.memory_resource()),
        teaql::Json(user_context.memory_resource(), domain::ScalarSubtype::ENTITY_NAME));
    for (const auto candidate : std::array<std::string_view, 4>{Probe::ENTITY_NAME,
                                                                domain::ScalarSubtype::ENTITY_NAME,
                                                                "scalar_type_probe",
                                                                "scalar_subtype"}) {
        object.find("_type_")->second = teaql::Json(user_context.memory_resource(), candidate);
        auto observed = user_context.decode_json_entity<Probe>(raw);
        std::cerr << "TYPE_CANDIDATE " << candidate << " accepted=" << bool(observed);
        if (!observed) {
            std::cerr << " error=" << observed.error().to_string(user_context.memory_resource());
        }
        std::cerr << '\n';
    }
    object.find("_type_")->second =
        teaql::Json(user_context.memory_resource(), domain::ScalarSubtype::ENTITY_NAME);
    auto view = user_context.decode_json_entity<Probe>(raw);
    if (!view) {
        std::cerr << "INHERITED_VIEW_ERROR "
                  << view.error().to_string(user_context.memory_resource()) << '\n';
        std::cerr << "INHERITED_VIEW_INPUT " << raw.dump(user_context.memory_resource()) << '\n';
    }
    check(bool(view), "declared direct child admits a native parent view");
    check(view.value().runtimeType() == domain::ScalarSubtype::ENTITY_NAME,
          "runtimeType preserves admitted child identity");
    check(domain::E::scalarTypeProbe(view.value()).getRequiredString().unwrap() == "TeaQL 类型 🌱",
          "inherited parent view retains selected scalar data");
    auto presented = std::move(view.value()).into_json(user_context.memory_resource());
    check(std::get<teaql::String>(member(presented, "_type_").data) ==
              domain::ScalarSubtype::ENTITY_NAME,
          "JSON presentation retains admitted runtime type");
    object.find("_type_")->second = teaql::Json(user_context.memory_resource(), "unknown_subtype");
    auto unknown = user_context.decode_json_entity<Probe>(raw);
    check(!unknown, "unknown runtime type is rejected");
}

int main(int argc, char** argv) {
    try {
        check(
            argc == 4,
            "usage: teaql_scalar_types seed|readback|scalars-seed|scalars-readback FIXTURE DATABASE_PATH");
        const auto phase = std::string_view(argv[1]);
        check(phase == "seed" || phase == "readback" || phase == "scalars-seed" ||
                  phase == "scalars-readback",
              "known scalar phase");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::setup(user_context, argv[3]);
        auto fixture = teaql::Json::parse(user_context.memory_resource(), read_file(argv[2]));
        check(bool(fixture), "explicit synthetic fixture parses");
        wire_cases(user_context, *fixture);
        complete_roundtrip(user_context, *fixture);
        persist(user_context, *fixture, phase == "seed" || phase == "scalars-seed");
        sqlite_identity_bounds(user_context);
        if (phase == "seed" || phase == "readback") {
            inherited_view(user_context, *fixture);
        }
        std::cout << "SCALAR_CPP_TYPES_OK " << phase << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCALAR_CPP_TYPES_FAILED " << error.what() << '\n';
        return 1;
    }
}
