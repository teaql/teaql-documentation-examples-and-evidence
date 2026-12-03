# customer_order: list_page

Load a page of `customer_order` rows in ID order with its total count. Initialize the trusted runtime and schema before querying.

```cpp
#include <order_workflow_service.hpp>
#include <cstdint>
#include <stdexcept>
#include <string_view>

namespace order_workflow_service::assist_workflows::customer_order {
inline const ::teaql::SmartList<CustomerOrder>& listPage(
    ::teaql::UserContext& user_context, std::string_view match, std::uint64_t offset, std::uint64_t size) {
    if (offset > 1000000 || size == 0 || size > 100) {
        throw std::invalid_argument("page exceeds the example application's allowed bounds");
    }
    auto Q = user_context.queries<query_factory>();
    auto request = Q.customerOrdersMinimal()
        .selectOrderNumber()
        .withOrderNumberContaining(match)
        .orderByIdAsc()
        .comment("what: load a stable page of customer_order rows")
        .purpose("why: display the rows and matching total in the list");
    return require_value(request.executeForPage(user_context, offset, size).wait());
}
}
```

Use `page.len()` for the number of returned rows and `page.total_count.value()` for the number of matches before offset and size are applied. An out-of-range offset can return zero rows with a nonzero total. For a nonempty page, read the selected `order_number` with `E::customerOrder(page[0]).getOrderNumber().eval()`. Rows and total use the same filter.

The example applies application page bounds. Consume the returned list before its UserContext closes.

## Continuous and retained-ID pages

Install stores once during trusted Context assembly, after runtime configuration. These stores are in-process, Context-owned infrastructure; they are not a Redis or remote cache adapter.

```cpp
#include <order_workflow_service.hpp>
#include <teaql/runtime/pagination.hpp>
#include <cstdint>
#include <stdexcept>

namespace order_workflow_service::assist_workflows::customer_order {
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
    auto request = Q.customerOrdersMinimal().orderByIdAsc();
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
```

Both option TTLs are `ttl_seconds`; 300 means five minutes. The retained-ID maximum bounds stored identities, not an authorization or query hard-limit override. Missing, expired, overflowing or ineligible optimization state may fall back to the exact query path. Keep the same filters, purpose and stable ordering on subsequent pages; purpose participates in the cursor key. Read `user_context.continuous_page_plan()` and `user_context.continuous_page_cursor_id()` for continuous execution, or `user_context.id_set_plan()` and `user_context.id_set_count()` for retained-ID execution. The final `OFFSET_FALLBACK:FIRST_PAGE` also describes successful cursor warmup after a cold nonzero offset; an intermediate miss observation can be replaced when the next boundary is stored. These are observations, not client-supplied authority. A cache namespace does not authorize data access. Test trusted scope binding before sharing a Global-owned store across independently assembled Contexts.
