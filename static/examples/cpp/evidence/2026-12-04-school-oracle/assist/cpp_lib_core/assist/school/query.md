# school: query

Fetch a specific `school` using its generated query, then execute with the same UserContext that created it. Initialize the trusted runtime and schema first.

```cpp
#include <school_management_service.hpp>
#include <cstdint>

namespace school_management_service::assist_workflows::school {
inline const ::teaql::SmartList<School>& queryById(
    ::teaql::UserContext& user_context, std::uint64_t id) {
    auto Q = user_context.queries<query_factory>();
    auto request = Q.schoolsMinimal()
        .withIdIs(id)
        .comment("what: look up the requested school ID")
        .purpose("why: show the caller the authorized school");
    return require_value(request.executeForList(user_context).wait());
}
}
```

Read projected values before the owning UserContext closes. See [E reads](expression.md) and [List Page](list_page.md) for field access and paging.

## Model fields

[`id`](fields/id.md), [`platform`](fields/platform.md), [`school_type`](fields/school_type.md), [`name`](fields/name.md), [`address`](fields/address.md), [`established_date`](fields/established_date.md), [`student_capacity`](fields/student_capacity.md), [`active`](fields/active.md), [`create_time`](fields/create_time.md), [`update_time`](fields/update_time.md), [`version`](fields/version.md)

See the [model index](../../ASSIST.md) for relation selection, grouping, roll-ups, facets and Context ownership.
