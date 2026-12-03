# platform: query

Fetch a specific `platform` using its generated query, then execute with the same UserContext that created it. Initialize the trusted runtime and schema first.

```cpp
#include <school_management_service.hpp>
#include <cstdint>

namespace school_management_service::assist_workflows::platform {
inline const ::teaql::SmartList<Platform>& queryById(
    ::teaql::UserContext& user_context, std::uint64_t id) {
    auto Q = user_context.queries<query_factory>();
    auto request = Q.platformsMinimal()
        .withIdIs(id)
        .comment("what: look up the requested platform ID")
        .purpose("why: show the caller the authorized platform");
    return require_value(request.executeForList(user_context).wait());
}
}
```

Read projected values before the owning UserContext closes. See [E reads](expression.md) and [List Page](list_page.md) for field access and paging.

## Model fields

[`id`](fields/id.md), [`name`](fields/name.md), [`base_url`](fields/base_url.md), [`create_time`](fields/create_time.md), [`update_time`](fields/update_time.md), [`version`](fields/version.md), [`school_type_list`](fields/school_type_list.md), [`school_list`](fields/school_list.md)

See the [model index](../../ASSIST.md) for relation selection, grouping, roll-ups, facets and Context ownership.
