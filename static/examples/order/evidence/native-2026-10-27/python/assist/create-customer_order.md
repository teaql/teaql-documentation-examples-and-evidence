model input: /Users/Philip/githome/teaql-io-site/artifacts/order/2026-10-27/model.xml
using https://api.teaql.io/latest/python-assist-create/customer_order
<!-- ephemeral -->

# Python Assist — Create `CustomerOrder`

Use the exact generated `Q.customer_orders()` entry point. Trusted actor,
tenant, policy, provider, initialization, and audit infrastructure belong to
`UserContext`, never to business input.

```python
from Q import Q


async def create_customer_order(
    commerce_platform,
    order_status,
    order_number,
    buyer_reference,
    currency_code,
    total_minor,
    order_note,
    create_time,
    update_time,
    context,
):
    entity = (
        Q.customer_orders()
        .comment("what: initialize Customer Order")
        .purpose("why: create Customer Order")
        .new_entity(context)
    )

    entity.update_commerce_platform(commerce_platform)
    entity.update_order_status(order_status)
    entity.update_order_number(order_number)
    entity.update_buyer_reference(buyer_reference)
    entity.update_currency_code(currency_code)
    entity.update_total_minor(total_minor)
    entity.update_order_note(order_note)
    entity.update_create_time(create_time)
    entity.update_update_time(update_time)

    await entity.audit_as(
        "Create Customer Order for the requested business operation"
    ).save(context)
    return entity
```

Only the generated updater methods above are writable. Constant candidates,
when present, use these exact allow-listed public methods:
- `update_order_status_to_draft()`
- `update_order_status_to_confirmed()`
- `update_order_status_to_cancelled()`


Compile and execute the source unchanged. Verify persistence and query-back.
Missing/blank intent, missing/blank audit reason, unknown fields, and attempted
trusted-context overrides must fail. Do not edit generated sources.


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

Capability: `create`.

- Validate and allow-list writable business fields; never mass-assign dynamic JSON.
- Create through the generated request/entity API, attach a non-empty audit reason,
  save with the same UserContext, and return the runtime's native save result.
- Add a negative test proving a missing audit reason cannot write.
