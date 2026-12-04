#include <school_management_service.hpp>
#include <array>
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string_view>
#include <utility>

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
    bool primary;
};

constexpr std::array seeds{Seed{"Riverside Primary School", 800, true, true},
                           Seed{"North Primary School", 300, true, true},
                           Seed{"West Primary School", 500, true, true},
                           Seed{"Lakeside Secondary School", 1200, true, false},
                           Seed{"Hill Secondary School", 500, false, false}};

void seed(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& before =
        domain::require_value(Q.schools()
                                  .limit(10)
                                  .comment("Check that the fixture database is empty")
                                  .purpose("Prevent duplicate fixture insertion")
                                  .executeForList(user_context)
                                  .wait());
    check(before.len() == 0, "clean business database");
    for (const auto& input : seeds) {
        auto& entity = Q.schools()
                           .comment("Construct a school from the retained School fixture")
                           .purpose("Seed the documentation consumer")
                           .newEntity(user_context);
        entity.updatePlatformId(1);
        entity.updateName(input.name);
        entity.updateAddress("12 River Road, Springfield");
        entity.updateEstablishedDate(teaql::Date::parse("1995-09-01").value());
        entity.updateStudentCapacity(input.capacity);
        entity.updateActive(input.active);
        if (input.primary) {
            entity.updateSchoolTypeToPrimary();
        } else {
            entity.updateSchoolTypeToSecondary();
        }
        const auto& saved = domain::require_value(
            domain::AuditedSaveExt<domain::School>::save(
                std::move(entity).audit_as("Seed one retained School fixture row"), user_context)
                .wait());
        check(domain::E::school(saved).getId().unwrap() > 0,
              "positive School ID in its own entity scope");
    }
}

void edit_and_recover(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& existing = domain::require_value(
        Q.schools()
            .selectSelfFields()
            .withNameIs("Riverside Primary School")
            .limit(1)
            .comment("Load complete current school state before editing")
            .purpose("Keep the optimistic version and authoritative scalar snapshot")
            .executeForOne(user_context)
            .wait());
    check(existing.has_value(), "update target exists");
    auto& edited = user_context.make<domain::School>(*existing);
    auto& stale = user_context.make<domain::School>(*existing);
    edited.updateAddress("99 Updated Road, Springfield");
    const auto& saved = domain::require_value(
        domain::AuditedSaveExt<domain::School>::save(
            std::move(edited).audit_as("Correct the school postal address"), user_context)
            .wait());
    check(domain::E::school(saved).getAddress().unwrap() == "99 Updated Road, Springfield",
          "real address update returned");
    stale.updateAddress("Stale address must not persist");
    const auto& conflict =
        domain::AuditedSaveExt<domain::School>::save(
            std::move(stale).audit_as("Verify stale School update rejection"), user_context)
            .wait();
    check(!conflict && conflict.error().kind() == teaql::RuntimeError::Kind::OptimisticLockConflict,
          "stale update rejected as optimistic conflict");

    auto& deleted = user_context.make<domain::School>(saved);
    const auto id = domain::E::school(saved).getId().unwrap();
    deleted.markForDeletion();
    domain::require_value(
        domain::AuditedSaveExt<domain::School>::save(
            std::move(deleted).audit_as("Temporarily retire the school"), user_context)
            .wait());
    const auto& hidden =
        domain::require_value(Q.schools()
                                  .withIdIs(id)
                                  .limit(1)
                                  .comment("Check normal reads after soft deletion")
                                  .purpose("Verify tombstone visibility")
                                  .executeForList(user_context)
                                  .wait());
    check(hidden.len() == 0, "deleted school hidden from normal query");
    const auto& tombstone =
        domain::require_value(Q.schools()
                                  .selectSelfFields()
                                  .withIdIs(id)
                                  .deletedRowsOnly()
                                  .limit(1)
                                  .comment("Load the complete negative-version tombstone")
                                  .purpose("Recover with the authoritative original version")
                                  .executeForOne(user_context)
                                  .wait());
    check(tombstone.has_value(), "tombstone loaded");
    auto& recovered = user_context.make<domain::School>(*tombstone);
    recovered.markToRecover();
    domain::require_value(
        domain::AuditedSaveExt<domain::School>::save(
            std::move(recovered).audit_as("Restore the retired school"), user_context)
            .wait());
}

void verify(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& rows =
        domain::require_value(Q.schools()
                                  .selectSelfFields()
                                  .orderByIdAsc()
                                  .limit(10)
                                  .comment("Read the complete persisted School fixture")
                                  .purpose("Verify business values and restart stability")
                                  .executeForList(user_context)
                                  .wait());
    check(rows.len() == 5, "five live schools");
    std::int64_t total = 0;
    for (std::size_t index = 0; index < seeds.size(); ++index) {
        auto E = domain::E::school(rows[index]);
        check(E.getName().unwrap() == seeds[index].name, "fixture name and stable order");
        total += E.getStudentCapacity().unwrap();
    }
    check(total == 3300, "fixture capacity sum 3300");
    check(domain::E::school(rows[0]).getAddress().unwrap() == "99 Updated Road, Springfield",
          "updated address readback");
    const auto& page =
        domain::require_value(Q.schools()
                                  .selectName()
                                  .orderByIdAsc()
                                  .comment("Load a bounded offset page with exact count")
                                  .purpose("Display the School list")
                                  .executeForPage(user_context, 2, 2)
                                  .wait());
    check(page.len() == 2 && page.total_count.value() == 5, "offset page and exact total");
    const auto& empty = domain::require_value(Q.schools()
                                                  .orderByIdAsc()
                                                  .comment("Load an offset beyond the final row")
                                                  .purpose("Preserve the total on an empty page")
                                                  .executeForPage(user_context, 100, 2)
                                                  .wait());
    check(empty.len() == 0 && empty.total_count.value() == 5, "empty page retains total");
    const auto& projected = domain::require_value(
        Q.schoolsMinimal()
            .selectName()
            .limit(1)
            .comment("Select only a name")
            .purpose("Verify the difference between an omitted field and NULL")
            .executeForOne(user_context)
            .wait());
    check(projected.has_value(), "projection target exists");
    auto missing = domain::E::school(*projected).getAddress().tryEval();
    check(missing.isErr(), "unselected address is NotLoaded");
    bool blank_rejected = false;
    try {
        Q.schools()
            .limit(1)
            .comment(" ")
            .purpose("Verify empty intent rejection")
            .executeForList(user_context)
            .wait();
    } catch (const std::invalid_argument& error) {
        blank_rejected = std::string_view(error.what()) == "query comment must not be empty";
    }
    check(blank_rejected, "blank comment rejected before execution");
}

int main(int argc, char** argv) {
    try {
        if (argc != 3) {
            throw std::invalid_argument("usage: teaql_console seed|readback DATABASE_PATH");
        }
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::setup(user_context, argv[2]);
        domain::require_value(user_context.ensure_schema().wait());
        if (std::string_view(argv[1]) == "seed") {
            seed(user_context);
            edit_and_recover(user_context);
        } else if (std::string_view(argv[1]) != "readback") {
            throw std::invalid_argument("unknown phase");
        }
        verify(user_context);
        std::cout << "SCHOOL_CPP_OK " << argv[1] << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_FAILED " << error.what() << '\n';
        return 1;
    }
}
