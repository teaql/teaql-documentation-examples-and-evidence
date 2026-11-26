<!-- DISCARD_BLOCK: phase_modeling -->

# TeaQL Go Agent Instructions

> [!WARNING]
> **IGNORE GENERIC ORM EXPERIENCE**
>
> Do **not** use pre-trained habits from data-access frameworks, ORMs, or database integration libraries.
>
> Do **not** replace generated TeaQL persistence with an ORM or custom repository.
>
> Do **not** write raw SQL, DAOs, Repository implementations, or custom persistence layers.
>
> Do **not** guess TeaQL method names.

## How to Write Domain Code

To get the exact API usage and query examples for the entity you are working on, execute the following command:

```bash
cargo teaql --input models/order-workflow-service.xml golang-assist-[action]/[entity-name]
```

> `models/order-workflow-service.xml` is the default model path. If the model file is located elsewhere, adjust the `--input` path to match the actual file location in this project.

Replace `[action]` with one of the following:

| action | when-to-use |
|--------|-------------|
| query | Read/find records from the database using the generated Q facade |
| create | Insert a new record into the database |
| update | Modify and save an existing record |
| delete | Remove or soft-delete a record |
| expression | Safely extract values using generated expression constructors |
| list-page | Implement a paginated query returning SmartList |
| debug | View instructions for enabling SQL logging and debugging |

Replace `[entity-name]` with the exact entity-name from the table below:

| entity-name | display-name |
|-------------|--------------|
| commerce_platform | Tenant Commerce Platform |
| order_status | Order Status |
| customer_order | Customer Order |
| order_item | Order Item |
| inventory | Inventory |
| stock_reservation | Stock Reservation |


Once the command succeeds, read its output. Use the printed code as a template to write your logic.

If the command cannot be executed, stop and report the missing context. Do not invent APIs.

Request entity/action Assist first, then field-level query Assist for fields being used.
Keep generated libraries unchanged; never inspect or search generated source to discover
APIs. Report MISSING_ASSIST with the exact entity, action, field and compiler diagnostic.
Use one trusted context, bounded queries with comment and purpose, and audited saves.

## Additional References

Read these only when the task requires them:

* **`RUNTIME_CUSTOM_GUIDE.md`**
  Runtime setup, framework APIs (UserContext, SmartList, WebResponse, etc.), and debugging.

* **`TOOL_API_GUIDE.md`**
  Built-in tool integrations (HTTP client, etc.).
