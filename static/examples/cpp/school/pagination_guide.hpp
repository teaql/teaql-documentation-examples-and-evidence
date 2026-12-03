#pragma once
// Exact C++ fences from the task-qualified list-page Assist; see adjacent provenance.
#include <school_management_service.hpp>
#include <cstdint>
#include <stdexcept>
#include <string_view>

namespace school_management_service::assist_workflows::school {
inline const ::teaql::SmartList<School>& listPage(
    ::teaql::UserContext& user_context, std::string_view match, std::uint64_t offset, std::uint64_t size) {
    if (offset > 1000000 || size == 0 || size > 100) {
        throw std::invalid_argument("page exceeds the example application's allowed bounds");
    }
    auto Q = user_context.queries<query_factory>();
    auto request = Q.schoolsMinimal()
        .selectName()
        .withNameContaining(match)
        .orderByIdAsc()
        .comment("what: load a stable page of school rows")
        .purpose("why: display the rows and matching total in the list");
    return require_value(request.executeForPage(user_context, offset, size).wait());
}
}
#include <school_management_service.hpp>
#include <teaql/runtime/pagination.hpp>
#include <cstdint>
#include <stdexcept>

namespace school_management_service::assist_workflows::school {
inline void installPagingStores(::teaql::UserContext& user_context) {
    auto& cursors = user_context.make<::teaql::InMemoryContinuousPageCursorStore>();
    user_context.set_continuous_page_cursor_store(user_context, cursors);
    auto& ids = user_context.make<::teaql::InMemoryIdSetStore>();
    user_context.set_id_set_store(user_context, ids);
}

inline const auto& optimizedPage(::teaql::UserContext& user_context,
                                  std::uint64_t offset, std::uint64_t size, bool retained_ids) {
    if (offset > 1000000 || size == 0 || size > 100) {
        throw std::invalid_argument("page exceeds the example application's allowed bounds");
    }
    auto Q = user_context.queries<query_factory>();
    auto request = Q.schoolsMinimal().orderByIdAsc();
    if (retained_ids) {
        request.optimizePaginationWithIdSetConfig("documentation", 300, 10000);
    } else {
        request.optimizeForContinuousPageFetchWith("documentation", 300);
    }
    return require_value(request.comment("Load an optimized page with stable ID ordering")
        .purpose("Display or export the authorized rows with exact count")
        .executeForPage(user_context, offset, size).wait());
}
}
