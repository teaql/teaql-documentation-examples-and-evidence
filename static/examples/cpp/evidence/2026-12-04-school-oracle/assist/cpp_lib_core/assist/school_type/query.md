# school_type: query

Fetch a specific `school_type` using its generated query, then execute with the same UserContext that created it. Initialize the trusted runtime and schema first.

```cpp
#include <school_management_service.hpp>
#include <cstdint>

namespace school_management_service::assist_workflows::school_type {
inline const ::teaql::SmartList<SchoolType>& queryById(
    ::teaql::UserContext& user_context, std::uint64_t id) {
    auto Q = user_context.queries<query_factory>();
    auto request = Q.schoolTypesMinimal()
        .withIdIs(id)
        .comment("what: look up the requested school_type ID")
        .purpose("why: show the caller the authorized school_type");
    return require_value(request.executeForList(user_context).wait());
}
}
```

Read projected values before the owning UserContext closes. See [E reads](expression.md) and [List Page](list_page.md) for field access and paging.

## Model fields

[`platform`](fields/platform.md), [`id`](fields/id.md), [`name`](fields/name.md), [`code`](fields/code.md), [`display_order`](fields/display_order.md), [`version`](fields/version.md), [`school_list`](fields/school_list.md)

See the [model index](../../ASSIST.md) for relation selection, grouping, roll-ups, facets and Context ownership.
