#include "pagination_guide.hpp"
#include <chrono>
#include <iostream>
#include <stdexcept>
#include <string>
#include <string_view>
#include <thread>

namespace domain = school_management_service;
namespace guide = domain::assist_workflows::school;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

void observe(teaql::UserContext& user_context, bool retained, std::string_view expected) {
    auto plan = retained ? user_context.id_set_plan() : user_context.continuous_page_plan();
    std::cout << "PLAN " << (plan ? std::string_view(*plan) : "<absent>") << '\n';
    check(plan && *plan == expected, "exact pagination plan");
}

void continuous(teaql::UserContext& user_context) {
    std::size_t next = 1;
    for (std::uint64_t offset : {0, 2, 4}) {
        const auto& page = guide::optimizedPage(user_context, offset, 2, false);
        check(page.total_count.value() == 5, "continuous exact total");
        check(page.len() == (offset == 4 ? 1 : 2), "continuous page size");
        for (const auto& school : page.data) {
            check(domain::E::school(school).getId().unwrap() == next++,
                  "continuous boundary without duplicates");
        }
        observe(user_context, false, offset == 0 ? "OFFSET_FALLBACK:FIRST_PAGE" : "CURSOR_SEEK");
    }
    check(next == 6, "continuous export visits every fixture identity");
    auto Q = user_context.queries<domain::query_factory>();
    auto cold = Q.schoolsMinimal()
                    .orderByIdAsc()
                    .optimizeForContinuousPageFetchWith("missing-cursor", 300)
                    .comment("Request a page without a preceding continuous boundary")
                    .purpose("Observe an exact offset fallback on cursor miss");
    const auto& random = domain::require_value(cold.executeForPage(user_context, 2, 2).wait());
    check(random.len() == 2 && random.total_count.value() == 5, "cursor miss preserves exact page");
    observe(user_context, false, "OFFSET_FALLBACK:FIRST_PAGE");
    const auto& warmed = domain::require_value(cold.executeForPage(user_context, 4, 2).wait());
    check(warmed.len() == 1 && domain::E::school(warmed[0]).getId().unwrap() == 5,
          "cold offset page establishes the next seek boundary");
    observe(user_context, false, "CURSOR_SEEK");
    const auto& nonseekable =
        domain::require_value(Q.schools()
                                  .selectName()
                                  .orderByNameAsc()
                                  .orderByIdAsc()
                                  .optimizeForContinuousPageFetchWith("name-order", 300)
                                  .comment("Use a stable ordering outside the ID-only seek shape")
                                  .purpose("Observe the supported exact fallback")
                                  .executeForPage(user_context, 0, 2)
                                  .wait());
    check(nonseekable.len() == 2 && nonseekable.total_count.value() == 5,
          "nonseekable order keeps total");
    check(domain::E::school(nonseekable[0]).getName().unwrap() == "Hill Secondary School",
          "fallback preserves requested name order");
    observe(user_context, false, "OFFSET_FALLBACK:ORDER_NOT_SEEKABLE_ID");
}

void retained(teaql::UserContext& user_context) {
    for (std::uint64_t offset : {0, 4, 2, 99}) {
        const auto& page = guide::optimizedPage(user_context, offset, 2, true);
        check(page.total_count.value() == 5, "retained-ID exact total");
        check(page.len() == (offset == 99  ? 0
                             : offset == 4 ? 1
                                           : 2),
              "retained-ID random page size");
        if (offset < 5) {
            check(domain::E::school(page[0]).getId().unwrap() == offset + 1,
                  "retained-ID random boundary");
        }
        observe(user_context, true, offset == 0 ? "ID_SET_BUILD" : "ID_SET_HIT");
        check(user_context.id_set_count().value() == 5, "retained-ID count observation");
    }
    auto Q = user_context.queries<domain::query_factory>();
    const auto& overflow =
        domain::require_value(Q.schoolsMinimal()
                                  .orderByIdAsc()
                                  .optimizePaginationWithIdSetConfig("too-small", 300, 4)
                                  .comment("Bound stored identities below the fixture size")
                                  .purpose("Verify overflow keeps the exact page and count")
                                  .executeForPage(user_context, 2, 2)
                                  .wait());
    check(overflow.len() == 2 && overflow.total_count.value() == 5,
          "ID-set overflow exact fallback");
    observe(user_context, true, "ID_SET_FALLBACK_LIMIT_EXCEEDED");
    const auto& filtered = domain::require_value(
        Q.schoolsMinimal()
            .withSchoolTypeIsPrimary()
            .orderByIdAsc()
            .optimizePaginationWithIdSetConfig("documentation", 300, 10000)
            .comment("Use a different business filter in the same cache namespace")
            .purpose("Verify cache keys preserve the query's membership")
            .executeForPage(user_context, 0, 2)
            .wait());
    check(filtered.len() == 2 && filtered.total_count.value() == 3,
          "filtered ID-set has its own membership");
    observe(user_context, true, "ID_SET_BUILD");
    check(user_context.id_set_count().value() == 3, "filtered ID-set count remains separate");
}

void expiration(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    auto request = Q.schoolsMinimal()
                       .orderByIdAsc()
                       .optimizePaginationWithIdSetConfig("short-lived", 1, 10)
                       .comment("Use a one-second retained-ID state")
                       .purpose("Verify state expiration by rebuilding the exact ID set");
    const auto& first = domain::require_value(request.executeForPage(user_context, 0, 2).wait());
    check(first.total_count.value() == 5, "expiring state initial exact total");
    observe(user_context, true, "ID_SET_BUILD");
    std::this_thread::sleep_for(std::chrono::milliseconds(1200));
    const auto& expired = domain::require_value(request.executeForPage(user_context, 2, 2).wait());
    check(expired.len() == 2 && expired.total_count.value() == 5,
          "expired state preserves page and total");
    observe(user_context, true, "ID_SET_BUILD");
}

int main(int argc, char** argv) {
    try {
        if (argc != 2) {
            throw std::invalid_argument("usage: teaql_school_paging DATABASE_PATH");
        }
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        domain::setup(*owner, argv[1]);
        guide::installPagingStores(*owner);
        continuous(*owner);
        retained(*owner);
        expiration(*owner);
        std::cout << "SCHOOL_CPP_PAGING_OK\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_PAGING_FAILED " << error.what() << '\n';
        return 1;
    }
}
