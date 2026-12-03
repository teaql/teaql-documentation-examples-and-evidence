#include "support.hpp"
#include <teaql/runtime/behavior.hpp>
#include <teaql/runtime/event.hpp>
#include <array>
#include <algorithm>
#include <limits>

class ObservedIds final : public teaql::IdSetStore {
    teaql::InMemoryIdSetStore& delegate_;

public:
    std::vector<Json> events;
    std::string last_key;
    using allocator_type = teaql::Allocator;

    ObservedIds(std::allocator_arg_t, teaql::Allocator, teaql::InMemoryIdSetStore& delegate)
        : delegate_(delegate) {}

    teaql::Memory memory_resource() const noexcept override {
        return delegate_.memory_resource();
    }

    teaql::AsyncOperation<teaql::PaginationResult<std::optional<teaql::RetainedIdSet>>>&
    get(teaql::Memory memory, std::string_view key) override {
        last_key = key;
        auto& operation = delegate_.get(memory, key);
        const auto& value = domain::require_value(operation.wait());
        events.push_back(
            object({{"op", quote("get")}, {"key", quote(key)}, {"hit", value ? "true" : "false"}}));
        return operation;
    }

    teaql::AsyncOperation<teaql::PaginationWriteResult>&
    put(teaql::Memory memory, const teaql::RetainedIdSet& value) override {
        std::vector<Json> ids;
        for (auto id : value.ids) {
            ids.push_back(number(id));
        }
        events.push_back(
            object({{"op", quote("put")}, {"key", quote(value.query_key)}, {"ids", array(ids)}}));
        return delegate_.put(memory, value);
    }

    teaql::AsyncOperation<teaql::PaginationWriteResult>& invalidate(teaql::Memory memory,
                                                                    std::string_view key) override {
        events.push_back(object({{"op", quote("invalidate")}, {"key", quote(key)}}));
        return delegate_.invalidate(memory, key);
    }
};

struct Session {
    std::string_view token, actor, tenant, buyer;
    bool writable;
};

// Synthetic server-owned adapter. Request JSON never populates these values.
constexpr std::array sessions{Session{"a", "ACTOR-A", "TENANT-A", "BUYER-A", true},
                              Session{"b", "ACTOR-B", "TENANT-A", "BUYER-B", true},
                              Session{"c", "ACTOR-C", "TENANT-B", "BUYER-A", true},
                              Session{"d", "ACTOR-D", "TENANT-B", "BUYER-B", true},
                              Session{"readonly", "ACTOR-READ", "TENANT-A", "BUYER-A", false}};

const Session* session(std::string_view token) {
    for (const auto& value : sessions) {
        if (value.token == token) {
            return &value;
        }
    }
    return nullptr;
}

const teaql::Json* find(const teaql::Json& value, std::string_view key) {
    const auto* object = std::get_if<teaql::Json::Object>(&value.data);
    if (!object) {
        return nullptr;
    }
    auto it = object->find(key);
    return it == object->end() ? nullptr : &it->second;
}

std::optional<std::uint64_t> unsigned_integer(const teaql::Json* value) {
    if (!value) {
        return {};
    }
    if (auto* n = std::get_if<std::uint64_t>(&value->data)) {
        return *n;
    }
    return {};
}

std::optional<std::string_view> string_value(const teaql::Json* value) {
    if (!value) {
        return {};
    }
    if (auto* s = std::get_if<teaql::String>(&value->data)) {
        return *s;
    }
    return {};
}

std::string_view validate(const Session* principal, const teaql::Json& request) {
    if (!principal) {
        return "UNAUTHENTICATED";
    }
    for (auto key : {"tenant", "buyer", "actor", "permissions", "policy", "userContext"}) {
        if (find(request, key)) {
            return "FORGED_SCOPE";
        }
    }
    const auto* fields = std::get_if<teaql::Json::Object>(&request.data);
    if (!fields) {
        return "INVALID_REQUEST";
    }
    auto op = string_value(find(request, "op")).value_or("");
    constexpr std::array allowed_ops{
        "list", "detail", "items", "summary", "retained", "edit-note", "edit-item"};
    if (std::find(allowed_ops.begin(), allowed_ops.end(), op) == allowed_ops.end()) {
        return "INVALID_REQUEST";
    }
    constexpr std::array allowed_fields{"op", "orderId", "orderNumber", "itemId", "limit", "patch"};
    for (const auto& [key, value] : *fields) {
        if (std::find(allowed_fields.begin(), allowed_fields.end(), std::string_view(key)) ==
            allowed_fields.end()) {
            return "INVALID_REQUEST";
        }
    }
    if (auto* size = find(request, "limit")) {
        auto n = unsigned_integer(size);
        if (!n || *n < 1 || *n > 2) {
            return "INVALID_BOUNDS";
        }
    }
    for (auto key : {"orderId", "itemId"}) {
        if (auto* value = find(request, key)) {
            auto id = unsigned_integer(value);
            if (!id || !*id) {
                return "INVALID_REQUEST";
            }
        }
    }
    if ((op == "detail" || op == "items" || op == "edit-note" || op == "edit-item") &&
        !find(request, "orderId") && !string_value(find(request, "orderNumber"))) {
        return "INVALID_REQUEST";
    }
    if ((op == "items" || op == "edit-item") && !find(request, "itemId")) {
        return "INVALID_REQUEST";
    }
    if (op == "edit-note" || op == "edit-item") {
        if (!principal->writable) {
            return "FORBIDDEN_OPERATION";
        }
        auto* patch = find(request, "patch");
        if (!patch) {
            return "FORBIDDEN_FIELD";
        }
        const auto* values = std::get_if<teaql::Json::Object>(&patch->data);
        if (!values || values->size() != 1) {
            return "FORBIDDEN_FIELD";
        }
        auto value = string_value(find(*patch, op == "edit-note" ? "orderNote" : "productName"));
        if (!value || value->empty() || value->size() > 80) {
            return "FORBIDDEN_FIELD";
        }
    } else if (find(request, "patch")) {
        return "FORBIDDEN_FIELD";
    }
    return {};
}

struct TrustedScope {
    using allocator_type = teaql::Allocator;
    const Session& principal;
    std::uint64_t root;

    TrustedScope(std::allocator_arg_t,
                 teaql::Allocator,
                 const Session& principal,
                 std::uint64_t root)
        : principal(principal), root(root) {}
};

const TrustedScope& scope_of(const teaql::UserContext& uc) {
    auto* scope = uc.get_named_resource<TrustedScope>("trusted_order_scope");
    check(scope, "Trusted Order scope missing");
    check(uc.user_identifier().value_or("") == scope->principal.actor,
          "Trusted actor differs from native UserContext");
    const auto root_result = uc.require_active_root("commerce_platform");
    const auto& root = domain::require_value(root_result);
    check(root.get().id == scope->root, "Trusted tenant differs from native active root");
    return *scope;
}

class ScopedPolicy final : public teaql::RequestPolicy {
    teaql::SelectQuery scope_;
    teaql::SelectQuery item_scope_;

public:
    using allocator_type = teaql::Allocator;

    ScopedPolicy(std::allocator_arg_t,
                 teaql::Allocator a,
                 const teaql::SelectQuery& scope,
                 const teaql::SelectQuery& items)
        : scope_(std::allocator_arg, a, scope), item_scope_(std::allocator_arg, a, items) {}

    // Same source compiles on the released package, where this callback is not
    // invoked. Its full gate must stay failed until the source runtime bridge is selected.
    teaql::Result<std::optional<teaql::Expr>, teaql::RuntimeError>
    mutation_guard(teaql::Memory memory,
                   const teaql::UserContext& uc,
                   const teaql::MutationRequest& request) const
#if defined(TEAQL_RUNTIME_HAS_MUTATION_GUARD)
        override
#endif
    {
        using Result = teaql::Result<std::optional<teaql::Expr>, teaql::RuntimeError>;
        const auto& scope = scope_of(uc);
        if (!scope.principal.writable) {
            return Result::err(memory,
                               teaql::RuntimeError::policy(memory, "Readonly trusted Order actor"));
        }
        const auto* selected = std::visit(
            [&](const auto& command) -> const teaql::SelectQuery* {
                using Command = std::remove_cvref_t<decltype(command)>;
                if constexpr (std::same_as<Command, teaql::UpdateCommand>) {
                    std::vector<Json> fields;
                    for (const auto& [field, value] : command.values.fields) {
                        fields.push_back(quote(field));
                    }
                    std::cout << "ORDER_GUARD_REQUEST_SHAPE "
                              << object({{"entity", quote(command.entity)},
                                         {"orderEntity", quote(scope_.entity)},
                                         {"itemEntity", quote(item_scope_.entity)},
                                         {"expectedVersion",
                                          command.expected_version_value
                                              ? number(*command.expected_version_value)
                                              : "null"},
                                         {"hasOldSnapshot", command.old_values ? "true" : "false"},
                                         {"fields", array(fields)}})
                              << '\n';
                    const auto* population = command.entity == scope_.entity        ? &scope_
                                             : command.entity == item_scope_.entity ? &item_scope_
                                                                                    : nullptr;
                    if (!population || !command.expected_version_value ||
                        *command.expected_version_value <= 0) {
                        return nullptr;
                    }
                    // Audited ledger batches carry these internal headers. The SQL
                    // compiler ignores id in SET and computes version from expected.
                    // Validate their carried values; they remain forbidden in the DTO.
                    const auto id = command.id.try_u64();
                    const auto expected = *command.expected_version_value;
                    if (!id || !*id || expected == std::numeric_limits<std::int64_t>::max()) {
                        return nullptr;
                    }
                    bool has_business = false;
                    for (const auto& [field, value] : command.values.fields) {
                        const auto business = population == &scope_ ? "order_note" : "product_name";
                        if (field == "id") {
                            if (value.try_u64() != id) {
                                return nullptr;
                            }
                        } else if (field == "version") {
                            if (value.try_i64() != expected + 1) {
                                return nullptr;
                            }
                        } else if (field == business) {
                            has_business = true;
                        } else if (field != "update_time") {
                            return nullptr;
                        }
                    }
                    return has_business ? population : nullptr;
                }
                return nullptr;
            },
            request.data);
        if (!selected || !selected->predicate) {
            return Result::err(
                memory,
                teaql::RuntimeError::policy(memory, "Mutation outside trusted Order edit profile"));
        }
        std::cout << "ORDER_TRUSTED_WRITE_GUARD "
                  << object({{"actor", quote(uc.user_identifier().value())},
                             {"root", number(scope.root)},
                             {"buyer", quote(scope.principal.buyer)},
                             {"entity", quote(selected->entity)}})
                  << '\n';
        return Result::ok(memory, std::optional<teaql::Expr>(selected->predicate->clone(memory)));
    }

    teaql::RuntimeHookResult enforce_select(teaql::Memory memory,
                                            const teaql::UserContext& uc,
                                            teaql::SelectQuery& query) const override {
        try {
            const auto& scope = scope_of(uc);
            if (query.entity == scope_.entity) {
                check(scope_.predicate.has_value(), "Trusted predicate missing");
                query.and_filter(*scope_.predicate);
            } else if (query.entity == item_scope_.entity) {
                check(item_scope_.predicate.has_value(), "Trusted item predicate missing");
                query.and_filter(*item_scope_.predicate);
            }
            std::cout << "ORDER_TRUSTED_POLICY "
                      << object({{"actor", quote(scope.principal.actor)},
                                 {"tenant", quote(scope.principal.tenant)},
                                 {"root", number(scope.root)},
                                 {"buyer", quote(scope.principal.buyer)},
                                 {"entity", quote(query.entity)}})
                      << '\n';
            return teaql::RuntimeHookResult::ok(memory, {});
        } catch (const std::exception&) {
            return teaql::RuntimeHookResult::err(
                memory,
                teaql::RuntimeError::policy(memory, "Trusted Order Context binding rejected"));
        }
    }
};

class ActorAudit final : public teaql::SafeAuditEventSink {
public:
    using allocator_type = teaql::Allocator;

    ActorAudit(std::allocator_arg_t, teaql::Allocator) {}

    teaql::RuntimeHookResult on_safe_event(teaql::Memory memory,
                                           const teaql::UserContext& uc,
                                           const teaql::SafeAuditEvent& event) const override {
        const auto& scope = scope_of(uc);
        std::cout << "ORDER_TRUSTED_AUDIT "
                  << object({{"actor", quote(uc.user_identifier().value())},
                             {"tenant", quote(scope.principal.tenant)},
                             {"root", number(scope.root)},
                             {"entity", quote(event.entity)},
                             {"id", event.entity_id ? number(*event.entity_id) : "null"}})
                  << '\n';
        return teaql::RuntimeHookResult::ok(memory, {});
    }
};

std::optional<std::uint64_t> assemble(teaql::UserContext& uc, const Session& principal) {
    uc.set_user_identifier(principal.actor);
    auto Q = uc.queries<domain::query_factory>();
    const auto& roots =
        domain::require_value(Q.commercePlatforms()
                                  .withTenantKeyIs(principal.tenant)
                                  .limit(2)
                                  .comment("Resolve tenant from trusted server session")
                                  .purpose("Bind the authorized Order scope")
                                  .executeForList(uc)
                                  .wait());
    if (roots.len() != 1) {
        return {};
    }
    const auto id = domain::E::commercePlatform(roots[0]).getId().unwrap();
    uc.with_active_root("commerce_platform", id);
    auto& trusted = uc.make<TrustedScope>(principal, id);
    uc.insert_named_resource("trusted_order_scope", uc, trusted);
    auto filter = Q.customerOrders()
                      .withCommercePlatformIs(id)
                      .withBuyerReferenceIs(principal.buyer)
                      .coreQuery();
    auto item_filter =
        Q.orderItems()
            .withCustomerOrderMatching(
                Q.customerOrders().withCommercePlatformIs(id).withBuyerReferenceIs(principal.buyer))
            .coreQuery();
    auto& policy = uc.make<ScopedPolicy>(filter, item_filter);
    uc.set_request_policy(uc, policy);
    auto& audit = uc.make<ActorAudit>();
    uc.set_custom_event_sink(uc, audit);
    scope_of(uc);
    std::cout << "ORDER_TRUSTED_CONTEXT "
              << object({{"actor", quote(uc.user_identifier().value())},
                         {"tenant", quote(principal.tenant)},
                         {"root", number(id)},
                         {"buyer", quote(principal.buyer)}})
              << '\n';
    return id;
}

#include "guard_negative.hpp"

Json order_row(const domain::CustomerOrder& order,
               bool children,
               std::optional<std::uint64_t> only_item = {}) {
    auto E = domain::E::customerOrder(order);
    const auto note = E.getOrderNote().unwrap();
    Json result = object({{"id", number(E.getId().unwrap())},
                          {"buyer", quote(E.getBuyerReference().unwrap())},
                          {"orderNumber", quote(E.getOrderNumber().unwrap())},
                          {"note", note ? quote(*note) : "null"},
                          {"totalMinor", number(E.getTotalMinor().unwrap())},
                          {"version", number(E.getVersion().unwrap())}});
    if (children) {
        check(bool(E.getOrderItemList().size().unwrap() <= 3), "Bounded child collection");
        std::vector<Json> items;
        for (const auto& item : order.orderItemList().data) {
            auto I = domain::E::orderItem(item);
            if (only_item && I.getId().unwrap() != *only_item) {
                continue;
            }
            items.push_back(object({{"id", number(I.getId().unwrap())},
                                    {"sku", quote(I.getSkuCode().unwrap())},
                                    {"productName", quote(I.getProductName().unwrap())},
                                    {"version", number(I.getVersion().unwrap())}}));
        }
        result.pop_back();
        result += ",\"items\":" + array(items) + '}';
    }
    return result;
}

Json execute(teaql::UserContext& uc, const teaql::Json& request) {
    const auto& scope = scope_of(uc);
    const auto& s = scope.principal;
    auto op = text(member(request, "op"));
    auto Q = uc.queries<domain::query_factory>();
    auto scoped = [&]() {
        return Q.customerOrders().withCommercePlatformIs(scope.root).withBuyerReferenceIs(s.buyer);
    };
    if (op == "summary") {
        const auto& values =
            domain::require_value(scoped()
                                      .countAs("count")
                                      .sumTotalMinorAs("amount")
                                      .limit(1)
                                      .comment("Summarize only authorized Orders")
                                      .purpose("Enforce tenant and buyer scope on aggregates")
                                      .executeForRows(uc)
                                      .wait());
        check(values.len() == 1, "Exactly one summary row");
        auto* amount = values[0].get("amount");
        check(amount, "Summary amount alias");
        return object({{"code", quote("OK")},
                       {"actor", quote(s.actor)},
                       {"tenant", quote(s.tenant)},
                       {"buyer", quote(s.buyer)},
                       {"count", number(aggregate(values[0], "count"))},
                       {"amount", amount->try_i64() ? number(*amount->try_i64()) : "null"}});
    }
    auto q = scoped().orderByIdAsc();
    if (op != "retained") {
        q.selectOrderItemListWith(Q.orderItems().orderByIdAsc().limit(3));
    }
    if (auto id = unsigned_integer(find(request, "orderId"))) {
        q.withIdIs(*id);
    }
    if (auto n = string_value(find(request, "orderNumber"))) {
        q.withOrderNumberIs(*n);
    }
    if (op == "retained") {
        q.optimizePaginationWithIdSetConfig("order-isolation-shared", 300, 20);
    }
    const auto size = unsigned_integer(find(request, "limit")).value_or(2);
    const auto& page = domain::require_value(
        q.comment("Load authorized Orders and bounded owned items")
            .purpose("Apply trusted tenant and buyer predicates before provider access")
            .executeForPage(uc, 0, size)
            .wait());
    if (op == "list" || op == "retained") {
        std::vector<Json> rows;
        for (const auto& order : page.data) {
            rows.push_back(order_row(order, op != "retained"));
        }
        Json result = object({{"code", quote("OK")},
                              {"actor", quote(s.actor)},
                              {"tenant", quote(s.tenant)},
                              {"buyer", quote(s.buyer)},
                              {"rows", array(rows)},
                              {"total", number(page.total_count.value())}});
        if (op == "retained") {
            result.pop_back();
            result += ",\"plan\":" + quote(uc.id_set_plan().value()) + '}';
        }
        return result;
    }
    if (page.len() != 1) {
        return object({{"code", quote("NOT_FOUND")}});
    }
    const auto& order = page[0];
    check(domain::E::customerOrder(order).getOrderItemList().size().unwrap() <= 3,
          "Loaded bounded items");
    const auto& items = order.orderItemList();
    if (items.len() > 2) {
        return object({{"code", quote("ITEM_LIMIT")}});
    }
    const domain::OrderItem* selected = nullptr;
    auto wanted = unsigned_integer(find(request, "itemId"));
    for (const auto& item : items.data) {
        if (wanted && domain::E::orderItem(item).getId().unwrap() == *wanted) {
            selected = &item;
        }
    }
    if ((op == "items" || op == "edit-item") && !selected) {
        return object({{"code", quote("NOT_FOUND")}});
    }
    if (op == "edit-note") {
        auto& edit = uc.make<domain::CustomerOrder>(order);
        edit.updateOrderNote(
            std::optional<teaql::String>(std::in_place,
                                         text(member(member(request, "patch"), "orderNote")),
                                         uc.memory_resource()));
        domain::require_value(
            domain::AuditedSaveExt<domain::CustomerOrder>::save(
                std::move(edit).audit_as("Edit own tenant and buyer Order note"), uc)
                .wait());
        return object({{"code", quote("OK")}, {"changed", "true"}});
    }
    if (op == "edit-item") {
        auto& edit = uc.make<domain::OrderItem>(*selected);
        edit.updateProductName(text(member(member(request, "patch"), "productName")));
        domain::require_value(
            domain::AuditedSaveExt<domain::OrderItem>::save(
                std::move(edit).audit_as("Edit own tenant and buyer Order item label"), uc)
                .wait());
        return object({{"code", quote("OK")}, {"changed", "true"}});
    }
    return object({{"code", quote("OK")},
                   {"actor", quote(s.actor)},
                   {"tenant", quote(s.tenant)},
                   {"buyer", quote(s.buyer)},
                   {"rows", array({order_row(order, true, op == "items" ? wanted : std::nullopt)})},
                   {"total", number(page.total_count.value())}});
}

Json handle(teaql::GlobalContext& global,
            teaql::IdSetStore& store,
            const char* database,
            std::string_view token,
            const teaql::Json& request,
            bool tamper = false) {
    const auto* principal = session(token);
    auto error = validate(principal, request);
    if (!error.empty()) {
        return object({{"code", quote(error)}});
    }
    auto owner = global.make_user_context();
    auto& uc = *owner;
    // Schema/bootstrap belongs to startup. Request configuration must not bind
    // bootstrap root 1 before resolving the actual trusted tenant.
    domain::configureRuntime(uc, database);
    uc.set_id_set_store(global, store);
    if (!assemble(uc, *principal)) {
        return object({{"code", quote("INVALID_TRUSTED_SCOPE")}});
    }
    if (tamper) {
        uc.set_user_identifier("FORGED-NATIVE-ACTOR");
    }
    return execute(uc, request);
}

void seed(teaql::GlobalContext& global, const char* database, const teaql::Json& fixture) {
    std::vector<std::uint64_t> roots;
    {
        auto owner = global.make_user_context();
        auto& uc = *owner;
        domain::setup(uc, database);
        auto Q = uc.queries<domain::query_factory>();
        const auto& before =
            domain::require_value(Q.customerOrders()
                                      .limit(1)
                                      .comment("Check empty isolated Order fixture")
                                      .purpose("Prevent duplicate isolation seeding")
                                      .executeForList(uc)
                                      .wait());
        check(before.len() == 0, "Fresh isolation database required");
        const auto& initial = domain::require_value(Q.commercePlatforms()
                                                        .limit(2)
                                                        .comment("Read initialized tenant root")
                                                        .purpose("Seed isolated Order fixture")
                                                        .executeForList(uc)
                                                        .wait());
        check(initial.len() == 1, "One initialized root");
        std::size_t n = 0;
        for (const auto& tenant : std::get<teaql::Json::Array>(member(fixture, "tenants").data)) {
            auto& root = n++ == 0 ? uc.make<domain::CommercePlatform>(initial[0])
                                  : Q.commercePlatforms()
                                        .comment("Create second tenant root")
                                        .purpose("Seed isolated Order fixture")
                                        .newEntity(uc);
            root.updateName(text(member(tenant, "name")));
            root.updateTenantKey(text(member(tenant, "key")));
            const auto& saved = domain::require_value(
                domain::AuditedSaveExt<domain::CommercePlatform>::save(
                    std::move(root).audit_as("Seed isolated tenant Order fixture"), uc)
                    .wait());
            roots.push_back(domain::E::commercePlatform(saved).getId().unwrap());
        }
    }
    std::size_t index = 0;
    for (const auto& tenant : std::get<teaql::Json::Array>(member(fixture, "tenants").data)) {
        auto owner = global.make_user_context();
        auto& uc = *owner;
        domain::configureRuntime(uc, database);
        uc.set_user_identifier("ISOLATION-SEED");
        uc.with_active_root("commerce_platform", roots[index++]);
        auto Q = uc.queries<domain::query_factory>();
        for (const auto& buyer : std::get<teaql::Json::Array>(member(fixture, "buyers").data)) {
            for (const auto& number :
                 std::get<teaql::Json::Array>(member(fixture, "orderNumbers").data)) {
                auto& order = Q.customerOrders()
                                  .comment("Create tenant-owned Order")
                                  .purpose("Seed isolated Order fixture")
                                  .newEntity(uc);
                order.updateCommercePlatformId(roots[index - 1]);
                order.updateOrderStatusToDraft();
                order.updateOrderNumber(text(number));
                order.updateBuyerReference(text(buyer));
                order.updateCurrencyCode(text(member(fixture, "currency")));
                order.updateTotalMinor(integer(member(fixture, "totalMinor")));
                std::string note = "Original " + std::string(text(member(tenant, "key"))) + ' ' +
                                   std::string(text(buyer));
                order.updateOrderNote(
                    std::optional<teaql::String>(std::in_place, note, uc.memory_resource()));
                const auto& saved = domain::require_value(
                    domain::AuditedSaveExt<domain::CustomerOrder>::save(
                        std::move(order).audit_as("Seed isolated tenant Order fixture"), uc)
                        .wait());
                auto id = domain::E::customerOrder(saved).getId().unwrap();
                for (const auto& line :
                     std::get<teaql::Json::Array>(member(fixture, "items").data)) {
                    auto& item = Q.orderItems()
                                     .comment("Create owned Order line")
                                     .purpose("Seed isolated Order fixture")
                                     .newEntity(uc);
                    item.updateCustomerOrderId(id);
                    item.updateSkuCode(text(member(line, "sku")));
                    item.updateProductName(text(member(line, "sku")));
                    item.updateQuantity(integer(member(line, "quantity")));
                    item.updateUnitPriceMinor(integer(member(line, "unitPriceMinor")));
                    item.updateLineTotalMinor(integer(member(line, "lineTotalMinor")));
                    domain::require_value(
                        domain::AuditedSaveExt<domain::OrderItem>::save(
                            std::move(item).audit_as("Seed isolated tenant Order fixture"), uc)
                            .wait());
                }
            }
        }
    }
}

int main(int argc, char** argv) {
    try {
        std::cout << std::unitbuf;
        check(
            argc == 4 || argc == 5,
            "usage: teaql_order_isolation seed|request|cache|cache-actor|binding-negative DATABASE INPUT_JSON [TRUSTED_SESSION]");
        teaql::GlobalContext global;
        auto parser = global.make_user_context();
        std::ifstream input(argv[3]);
        check(bool(input), "Readable explicit fixture/request");
        std::string source(std::istreambuf_iterator<char>(input), {});
        auto parsed = teaql::Json::parse(parser->memory_resource(), source);
        check(parsed.has_value(), "Valid input JSON");
        std::string_view phase = argv[1];
        Json result;
        auto& delegate = global.make<teaql::InMemoryIdSetStore>();
        auto& store = global.make<ObservedIds>(delegate);
        if (phase == "bootstrap") {
            auto owner = global.make_user_context();
            domain::setup(*owner, argv[2]);
            result = "{}";
        } else if (phase == "seed") {
            seed(global, argv[2], *parsed);
            result = "{}";
        } else {
            std::cout << "ORDER_ISOLATION_BEGIN\n";
            if (phase == "request") {
                result = handle(global, store, argv[2], argc == 5 ? argv[4] : "", *parsed);
            } else if (phase == "cache" || phase == "cache-actor") {
                auto request = teaql::Json::parse(parser->memory_resource(),
                                                  "{\"op\":\"retained\",\"limit\":1}");
                std::vector<Json> pages;
                if (phase == "cache") {
                    for (auto token : {"a", "b", "c", "a"}) {
                        pages.push_back(handle(global, store, argv[2], token, *request));
                    }
                } else {
                    for (auto token : {"a", "readonly", "a"}) {
                        pages.push_back(handle(global, store, argv[2], token, *request));
                    }
                }
                result = object({{"pages", array(pages)}});
            } else if (phase == "guard-negative") {
                check(argc == 5, "Explicit guard control required");
                result = guard_negative(global, argv[2], argv[4]);
            } else if (phase == "binding-negative") {
                try {
                    handle(global, store, argv[2], "a", *parsed, true);
                    throw std::runtime_error("Native actor mismatch accepted");
                } catch (const std::exception& e) {
                    check(std::string_view(e.what()) ==
                              "Trusted actor differs from native UserContext",
                          "Exact binding rejection");
                    result = object({{"code", quote("NATIVE_CONTEXT_REJECTED")}});
                }
            } else {
                throw std::runtime_error("Unknown phase");
            }
        }
        std::cout << "ORDER_ID_STORE_EVENTS " << array(store.events) << '\n';
        std::cout << "ORDER_ISOLATION_RESULT " << result << "\nORDER_OK phase=" << phase << '\n';
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "ORDER_ISOLATION_FAILED " << e.what() << '\n';
        return 1;
    }
}
