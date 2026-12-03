#include <school_management_service.hpp>
#include <array>
#include <cstdint>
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
        } else if (phase == "same" || phase == "configured") {
            phonetic(user_context);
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
