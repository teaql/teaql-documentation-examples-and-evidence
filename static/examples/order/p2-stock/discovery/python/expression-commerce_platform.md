<!-- ephemeral -->

# Python Assist — Expression `Tenant Commerce Platform`

The generated E facade preserves Value, loaded `None`, and NotLoaded. `eval()`
returns a native value for the first two and raises `TeaQLNotLoadedError` for
the third. `or_if_null` is null-only and never hides NotLoaded.

```python
from E import E
from models.commerce_platform import CommercePlatform


def extract_commerce_platform_id(entity: CommercePlatform):
    return E.commerce_platform(entity).id().eval()


def extract_commerce_platform_id_or_if_null(entity: CommercePlatform, fallback):
    return E.commerce_platform(entity).id().or_if_null(fallback)


def extract_commerce_platform_name(entity: CommercePlatform):
    return E.commerce_platform(entity).name().eval()


def extract_commerce_platform_name_or_if_null(entity: CommercePlatform, fallback):
    return E.commerce_platform(entity).name().or_if_null(fallback)


def extract_commerce_platform_create_time(entity: CommercePlatform):
    return E.commerce_platform(entity).create_time().eval()


def extract_commerce_platform_create_time_or_if_null(entity: CommercePlatform, fallback):
    return E.commerce_platform(entity).create_time().or_if_null(fallback)


def extract_commerce_platform_update_time(entity: CommercePlatform):
    return E.commerce_platform(entity).update_time().eval()


def extract_commerce_platform_update_time_or_if_null(entity: CommercePlatform, fallback):
    return E.commerce_platform(entity).update_time().or_if_null(fallback)


def extract_commerce_platform_tenant_key(entity: CommercePlatform):
    return E.commerce_platform(entity).tenant_key().eval()


def extract_commerce_platform_tenant_key_or_if_null(entity: CommercePlatform, fallback):
    return E.commerce_platform(entity).tenant_key().or_if_null(fallback)


def extract_commerce_platform_reservation_sequence(entity: CommercePlatform):
    return E.commerce_platform(entity).reservation_sequence().eval()


def extract_commerce_platform_reservation_sequence_or_if_null(entity: CommercePlatform, fallback):
    return E.commerce_platform(entity).reservation_sequence().or_if_null(fallback)


def extract_commerce_platform_version(entity: CommercePlatform):
    return E.commerce_platform(entity).version().eval()


def extract_commerce_platform_version_or_if_null(entity: CommercePlatform, fallback):
    return E.commerce_platform(entity).version().or_if_null(fallback)


def aggregate_commerce_platform_order_status_list_size(entity: CommercePlatform):
    return E.commerce_platform(entity).order_status_list().size().eval()


def first_commerce_platform_order_status_list_id(entity: CommercePlatform):
    return E.commerce_platform(entity).order_status_list().first().id().eval()


def get_commerce_platform_order_status_list_id(entity: CommercePlatform, index: int):
    return E.commerce_platform(entity).order_status_list().get(index).id().eval()


def aggregate_commerce_platform_customer_order_list_size(entity: CommercePlatform):
    return E.commerce_platform(entity).customer_order_list().size().eval()


def first_commerce_platform_customer_order_list_id(entity: CommercePlatform):
    return E.commerce_platform(entity).customer_order_list().first().id().eval()


def get_commerce_platform_customer_order_list_id(entity: CommercePlatform, index: int):
    return E.commerce_platform(entity).customer_order_list().get(index).id().eval()


def aggregate_commerce_platform_inventory_list_size(entity: CommercePlatform):
    return E.commerce_platform(entity).inventory_list().size().eval()


def first_commerce_platform_inventory_list_id(entity: CommercePlatform):
    return E.commerce_platform(entity).inventory_list().first().id().eval()


def get_commerce_platform_inventory_list_id(entity: CommercePlatform, index: int):
    return E.commerce_platform(entity).inventory_list().get(index).id().eval()


def aggregate_commerce_platform_stock_reservation_list_size(entity: CommercePlatform):
    return E.commerce_platform(entity).stock_reservation_list().size().eval()


def first_commerce_platform_stock_reservation_list_id(entity: CommercePlatform):
    return E.commerce_platform(entity).stock_reservation_list().first().id().eval()


def get_commerce_platform_stock_reservation_list_id(entity: CommercePlatform, index: int):
    return E.commerce_platform(entity).stock_reservation_list().get(index).id().eval()



```

Select every traversed field and relation. Never catch `TeaQLNotLoadedError`
merely to supply a default, and never replace generated E accessors with direct
attribute access.

---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact PYTHON generated and
runtime APIs. Discover APIs through the generated application AGENTS.md and progressive
model-aware Assist. Do not inspect generated domain-library source.

- Do not create plurals by appending `s` or `es`; use the centralized generated plural.
- Human and non-human entities use different generated predicate vocabularies. Preserve
  forms such as “who are active” and “whose email is”; never infer them from English.
- Configure filters, projection, paging, and other query options before `purpose(...)`.
  Comment may appear anywhere in the chain. Purpose enters the executable stage; execution
  requires both values, but comment does not have to immediately precede purpose.
- Every execute/list/stream and every save accepts exactly one context argument:
  `UserContext`. Name that argument `context`, never `runtime`; data services and global
  policy are injected when the context is built. Reserve `runtime` for process-level
  runtime ownership, provider/pool setup, and module assembly.
- Tenant, merchant, identity, permissions, request policy, purpose policy, hard limit,
  and continuous-page cursor policy come only from trusted context, never dynamic JSON or TFP.
- If the required operation is absent after current entity/action and required field
  Assist, stop that path and report MISSING_ASSIST. Do not guess an API or search the
  generated library as a fallback.
- Create each application-owned source file once. After its first compile attempt,
  repair only the smallest block identified by the exact compiler or test diagnostic.
  Preserve unrelated code; do not rewrite the complete file as an error-recovery loop.
- Before a repair that would replace more than 25% of an existing application file,
  stop and report LARGE_REWRITE_REQUEST with the file, exact diagnostic, reason, and
  estimated scope. Initial creation and model-driven regeneration are not repairs.

Capability: `expression`.

- Distinguish a loaded null from a field or relation that was not projected. A
  NotLoaded/coding error must remain visible; do not turn it into an ordinary null.
- Select every traversed relation first and use the generated E/expression API for
  scalar, object, and list traversal. Do not translate Java accessor names by guess.
