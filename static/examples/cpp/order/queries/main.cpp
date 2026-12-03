#include <order_workflow_service.hpp>
#include <teaql/runtime/pagination.hpp>
#include <chrono>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iterator>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <thread>
#include <utility>
#include <vector>

namespace domain = order_workflow_service;
using Json = std::string;

void check(bool v, std::string_view why) {
    if (!v) {
        throw std::runtime_error(std::string(why));
    }
}

Json quote(std::string_view s) {
    Json out = "\"";
    constexpr char hex[] = "0123456789abcdef";
    for (unsigned char c : s) {
        if (c == '"' || c == '\\') {
            out += '\\';
            out += char(c);
        } else if (c < 32) {
            out += "\\u00";
            out += hex[c >> 4];
            out += hex[c & 15];
        } else {
            out += char(c);
        }
    }
    return out + '"';
}

template <class T>
Json number(T n) {
    return std::to_string(n);
}

Json array(const std::vector<Json>& values) {
    Json out = "[";
    for (const auto& v : values) {
        if (out.size() > 1) {
            out += ',';
        }
        out += v;
    }
    return out + "]";
}

Json object(std::initializer_list<std::pair<std::string_view, Json>> fields) {
    Json out = "{";
    for (const auto& [k, v] : fields) {
        if (out.size() > 1) {
            out += ',';
        }
        out += quote(k) + ':' + v;
    }
    return out + "}";
}

const teaql::Json& member(const teaql::Json& value, std::string_view key) {
    return std::get<teaql::Json::Object>(value.data)
        .at(teaql::String(key, value.memory_resource()));
}

std::string_view text(const teaql::Json& v) {
    return std::get<teaql::String>(v.data);
}

std::int64_t integer(const teaql::Json& v) {
    if (auto n = std::get_if<std::int64_t>(&v.data)) {
        return *n;
    }
    auto n = std::get<std::uint64_t>(v.data);
    check(n <= INT64_MAX, "Input integer bound");
    return std::int64_t(n);
}

std::int64_t aggregate(const teaql::CompactRow& row, std::string_view key) {
    auto* value = row.get(key);
    check(value && value->try_i64(), "Missing exact integer aggregate");
    return *value->try_i64();
}

void seed(teaql::UserContext& uc, const teaql::Json& fixture) {
    auto Q = uc.queries<domain::query_factory>();
    const auto& before = domain::require_value(Q.customerOrders()
                                                   .limit(1)
                                                   .comment("Check empty Order query fixture")
                                                   .purpose("Prevent duplicate seeding")
                                                   .executeForList(uc)
                                                   .wait());
    check(before.len() == 0, "Fresh business database required");
    for (const auto& input : std::get<teaql::Json::Array>(member(fixture, "orders").data)) {
        auto& order = Q.customerOrders()
                          .comment("Construct query fixture order")
                          .purpose("Seed original shared Order query population")
                          .newEntity(uc);
        order.updateCommercePlatformId(1);
        auto status = text(member(input, "order_status"));
        if (status == "DRAFT") {
            order.updateOrderStatusToDraft();
        } else if (status == "CONFIRMED") {
            order.updateOrderStatusToConfirmed();
        } else if (status == "CANCELLED") {
            order.updateOrderStatusToCancelled();
        } else {
            throw std::runtime_error("Unknown fixture status");
        }
        order.updateOrderNumber(text(member(input, "order_number")));
        order.updateBuyerReference(text(member(input, "buyer_reference")));
        order.updateCurrencyCode(text(member(input, "currency_code")));
        order.updateTotalMinor(integer(member(input, "total_minor")));
        const auto& note = member(input, "order_note");
        if (std::holds_alternative<std::monostate>(note.data)) {
            order.updateOrderNote(std::nullopt);
        } else {
            order.updateOrderNote(
                std::optional<teaql::String>(std::in_place, text(note), uc.memory_resource()));
        }
        const auto& saved = domain::require_value(
            domain::AuditedSaveExt<domain::CustomerOrder>::save(
                std::move(order).audit_as("Seed original Order query fixture"), uc)
                .wait());
        const auto id = domain::E::customerOrder(saved).getId().unwrap();
        for (const auto& line : std::get<teaql::Json::Array>(member(input, "items").data)) {
            auto& item = Q.orderItems()
                             .comment("Construct query fixture line")
                             .purpose("Seed original bounded Order child population")
                             .newEntity(uc);
            item.updateCustomerOrderId(id);
            item.updateSkuCode(text(member(line, "sku_code")));
            item.updateProductName(text(member(line, "product_name")));
            item.updateQuantity(integer(member(line, "quantity")));
            item.updateUnitPriceMinor(integer(member(line, "unit_price_minor")));
            item.updateLineTotalMinor(integer(member(line, "line_total_minor")));
            domain::require_value(
                domain::AuditedSaveExt<domain::OrderItem>::save(
                    std::move(item).audit_as("Seed original Order query line"), uc)
                    .wait());
        }
    }
}

Json rows(const teaql::SmartList<domain::CustomerOrder>& values, bool preview) {
    std::vector<Json> result;
    for (const auto& order : values.data) {
        auto E = domain::E::customerOrder(order);
        Json row = object({{"id", number(E.getId().unwrap())},
                           {"orderNumber", quote(E.getOrderNumber().unwrap())},
                           {"buyer", quote(E.getBuyerReference().unwrap())},
                           {"totalMinor", number(E.getTotalMinor().unwrap())},
                           {"version", number(E.getVersion().unwrap())}});
        if (preview) {
            std::vector<Json> lines;
            auto items = E.getOrderItemList();
            for (std::size_t n = 0; n < items.size().unwrap(); ++n) {
                auto i = items.get(n);
                lines.push_back(object({{"id", number(i.getId().unwrap())},
                                        {"sku", quote(i.getSkuCode().unwrap())},
                                        {"lineTotalMinor", number(i.getLineTotalMinor().unwrap())},
                                        {"version", number(i.getVersion().unwrap())}}));
            }
            row.pop_back();
            row += ",\"items\":" + array(lines) + '}';
        }
        result.push_back(std::move(row));
    }
    return array(result);
}

template <class Request>
const auto& page(teaql::UserContext& uc,
                 Request request,
                 std::uint64_t offset,
                 std::uint64_t size,
                 std::string_view comment = "Read bounded Order pages") {
    return domain::require_value(
        request.comment(comment)
            .purpose("Compare authorized membership exact count and native plan")
            .executeForPage(uc, offset, size)
            .wait());
}

Json bounded(teaql::UserContext& uc, const teaql::Json& spec) {
    auto offset = integer(member(spec, "offset")), size = integer(member(spec, "limit"));
    auto buyer = text(member(spec, "buyer"));
    std::cout << "ORDER_PAGES_BEGIN\n";
    if (offset < 0 || size < 1 || size > 3) {
        return object({{"rejected", "true"},
                       {"reason", quote("Page bounds must be offset >= 0 and limit in [1, 3]")}});
    }
    auto Q = uc.queries<domain::query_factory>();
    const auto& p = page(
        uc,
        Q.customerOrders()
            .withBuyerReferenceIs(buyer)
            .orderByTotalMinorAsc()
            .orderByIdAsc()
            .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAsc().orderByIdAsc().limit(1)),
        offset,
        size);
    return object({{"offset", number(offset)},
                   {"limit", number(size)},
                   {"buyer", quote(buyer)},
                   {"rows", rows(p, true)},
                   {"total", number(p.total_count.value())}});
}

Json continuous(teaql::UserContext& uc, const teaql::Json& spec) {
    auto Q = uc.queries<domain::query_factory>();
    auto mode = text(member(spec, "mode"));
    bool complete = mode == "asc" || mode == "desc";
    check(complete || mode == "miss" || mode == "composite" || mode == "predicate",
          "Unknown export mode");
    auto& store = uc.make<teaql::InMemoryContinuousPageCursorStore>();
    uc.set_continuous_page_cursor_store(uc, store);
    std::vector<Json> pages;
    unsigned fallback = 0, seek = 0;
    bool ended = false;
    std::cout << "ORDER_PAGES_BEGIN\n";
    for (unsigned index = 0; index < (complete ? 10 : 2); ++index) {
        auto offset = (index + (mode == "miss" ? 1 : 0)) * 3;
        std::string_view buyer =
            mode == "predicate" && index == 1 ? "BUYER-CONTROL" : "BUYER-EXPORT";
        auto request = Q.customerOrders().withBuyerReferenceIs(buyer);
        if (mode == "composite") {
            request.orderByTotalMinorAsc().orderByIdAsc();
        } else if (mode == "desc") {
            request.orderByIdDesc();
        } else {
            request.orderByIdAsc();
        }
        std::cout << "ORDER_EXPORT_PAGE " << index << '\n';
        request.optimizeForContinuousPageFetchWith(std::string("order-export-") + std::string(mode),
                                                   300);
        const auto& p = page(uc, request, offset, 3, "Export Order pages");
        auto plan = uc.continuous_page_plan().value();
        if (plan == "CURSOR_SEEK") {
            ++seek;
        } else if (plan.starts_with("OFFSET_FALLBACK:")) {
            ++fallback;
        }
        pages.push_back(object({{"offset", number(offset)},
                                {"buyer", quote(buyer)},
                                {"rows", rows(p, false)},
                                {"total", number(p.total_count.value())},
                                {"plan", quote(plan)}}));
        if (complete && p.len() == 0) {
            ended = true;
            break;
        }
    }
    check(!complete || ended, "Export budget exhausted");
    return object({{"mode", quote(mode)},
                   {"pages", array(pages)},
                   {"fallbackCount", number(fallback)},
                   {"seekCount", number(seek)}});
}

// A synchronous observation adapter for this immediate in-memory implementation.
// It is not a general adapter for asynchronous/remote stores.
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

Json retained(teaql::UserContext& uc, const teaql::Json& spec) {
    auto Q = uc.queries<domain::query_factory>();
    auto mode = text(member(spec, "id"));
    auto& delegate = uc.make<teaql::InMemoryIdSetStore>();
    auto& store = uc.make<ObservedIds>(delegate);
    uc.set_id_set_store(uc, store);
    std::vector<Json> pages;
    std::cout << "ORDER_INSIGHTS_BEGIN\n";
    std::size_t index = 0;
    for (const auto& offset_value : std::get<teaql::Json::Array>(member(spec, "offsets").data)) {
        if (mode == "expiry" && index == 1) {
            auto start = std::chrono::steady_clock::now();
            std::this_thread::sleep_for(std::chrono::milliseconds(1300));
            auto elapsed = std::chrono::duration_cast<std::chrono::milliseconds>(
                               std::chrono::steady_clock::now() - start)
                               .count();
            store.events.push_back(object({{"op", quote("wait")}, {"elapsedMs", number(elapsed)}}));
        }
        if (mode == "invalidate" && index == 2) {
            check(!store.last_key.empty(), "Actual retained key required");
            domain::require_value(store.invalidate(uc.memory_resource(), store.last_key).wait());
        }
        std::string_view buyer = mode == "empty"                     ? "BUYER-MISSING"
                                 : mode == "isolation" && index == 1 ? "BUYER-CONTROL"
                                                                     : "BUYER-EXPORT";
        auto offset = integer(offset_value);
        std::cout << "ORDER_RETAINED_PAGE " << index++ << '\n';
        const auto& p = page(uc,
                             Q.customerOrders()
                                 .withBuyerReferenceIs(buyer)
                                 .withCurrencyCodeIs("USD")
                                 .orderByTotalMinorAsc()
                                 .orderByIdAsc()
                                 .optimizePaginationWithIdSetConfig(std::string("order-retained-") +
                                                                        std::string(mode),
                                                                    mode == "expiry" ? 1 : 300,
                                                                    mode == "overflow" ? 4 : 20),
                             offset,
                             3);
        pages.push_back(object({{"offset", number(offset)},
                                {"buyer", quote(buyer)},
                                {"currency", quote("USD")},
                                {"rows", rows(p, false)},
                                {"total", number(p.total_count.value())},
                                {"plan", quote(uc.id_set_plan().value())},
                                {"observedCount", number(uc.id_set_count().value())}}));
    }
    return object(
        {{"mode", quote(mode)}, {"pages", array(pages)}, {"events", array(store.events)}});
}

Json buckets(const teaql::SmartList<domain::CustomerOrder>& list) {
    const auto* values = list.facet("statuses");
    check(values, "Missing status facet");
    Json out = "{";
    for (const auto& row : values->data) {
        auto* code = row.get("code");
        check(code && code->try_text(), "Missing status code");
        if (out.size() > 1) {
            out += ',';
        }
        out += quote(*code->try_text()) + ':' + number(aggregate(row, "count"));
    }
    return out + '}';
}

Json summary(teaql::UserContext& uc, const teaql::Json& spec) {
    auto Q = uc.queries<domain::query_factory>();
    auto buyer = text(member(spec, "buyer")), currency = text(member(spec, "currency"));
    auto minimum = integer(member(spec, "minimum"));
    std::cout << "ORDER_INSIGHTS_BEGIN\n";
    auto filtered = [&]() {
        return Q.customerOrders()
            .withBuyerReferenceIs(buyer)
            .withCurrencyCodeIs(currency)
            .withTotalMinorGreaterThanOrEqualTo(minimum);
    };
    const auto& grouped =
        domain::require_value(filtered()
                                  .groupByOrderStatusAs("statusId")
                                  .countAs("count")
                                  .sumTotalMinorAs("totalMinor")
                                  .limit(4)
                                  .comment("Group filtered Orders by status")
                                  .purpose("Compute exact same-currency business amounts in SQLite")
                                  .executeForRows(uc)
                                  .wait());
    const auto& totals =
        domain::require_value(filtered()
                                  .countAs("count")
                                  .sumTotalMinorAs("totalMinor")
                                  .limit(1)
                                  .comment("Summarize complete filtered Order set")
                                  .purpose("Keep exact count independent from page size")
                                  .executeForRows(uc)
                                  .wait());
    std::vector<Json> groups, sums, sets;
    Json visible;
    std::uint64_t count = 0;
    for (const auto& row : grouped.data) {
        groups.push_back(object({{"statusId", number(aggregate(row, "statusId"))},
                                 {"count", number(aggregate(row, "count"))},
                                 {"totalMinor", number(aggregate(row, "totalMinor"))}}));
    }
    for (const auto& row : totals.data) {
        auto* amount = row.get("totalMinor");
        check(amount, "Missing sum alias");
        sums.push_back(
            object({{"count", number(aggregate(row, "count"))},
                    {"totalMinor", amount->try_i64() ? number(*amount->try_i64()) : "null"}}));
    }
    for (bool all : {true, false}) {
        auto child = Q.orderStatusesMinimal()
                         .selectCode()
                         .countCustomerOrdersAs("count")
                         .orderByIdAsc()
                         .limit(4)
                         .comment("Count matching orders for each status facet");
        const auto& p = page(
            uc,
            filtered()
                .facetByOrderStatusAsWithOptions("statuses", child, all)
                .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAsc().orderByIdAsc().limit(1))
                .orderByIdAsc(),
            0,
            3);
        sets.push_back(buckets(p));
        if (all) {
            visible = rows(p, true);
            count = p.total_count.value();
        }
    }
    return object({{"buyer", quote(buyer)},
                   {"currency", quote(currency)},
                   {"minimum", number(minimum)},
                   {"groups", array(groups)},
                   {"summary", array(sums)},
                   {"allBuckets", sets[0]},
                   {"matchedBuckets", sets[1]},
                   {"rows", visible},
                   {"total", number(count)}});
}

int main(int argc, char** argv) {
    try {
        std::cout << std::unitbuf;
        check(
            argc == 4,
            "usage: teaql_order_queries seed|bounded|export|retained|summary DATABASE INPUT_JSON");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& uc = *owner;
        domain::setup(uc, argv[2]);
        std::ifstream stream(argv[3]);
        check(bool(stream), "Readable explicit input required");
        std::string source(std::istreambuf_iterator<char>(stream), {});
        auto input = teaql::Json::parse(uc.memory_resource(), source);
        check(input.has_value(), "Valid JSON input required");
        std::string_view phase = argv[1];
        Json result;
        if (phase == "seed") {
            seed(uc, *input);
            result = "{}";
        } else if (phase == "bounded") {
            result = bounded(uc, *input);
        } else if (phase == "export") {
            result = continuous(uc, *input);
        } else if (phase == "retained") {
            result = retained(uc, *input);
        } else if (phase == "summary") {
            result = summary(uc, *input);
        } else {
            throw std::runtime_error("Unknown phase");
        }
        std::cout << "ORDER_QUERY " << result << '\n';
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "ORDER_QUERY_FAILED " << e.what() << '\n';
        return 1;
    }
}
