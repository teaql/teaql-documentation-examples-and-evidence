#include <order_workflow_service.hpp>
#include <array>
#include <cstdint>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string_view>
#include <utility>

namespace domain = order_workflow_service;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

constexpr std::array<std::string_view, 3> numbers{
    "ORD-2026-1001", "ORD-2026-1002", "ORD-2026-1003"};

void seed(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& before =
        domain::require_value(Q.customerOrders()
                                  .limit(10)
                                  .comment("Check the clean Order fixture database")
                                  .purpose("Prevent duplicate order seeding")
                                  .executeForList(user_context)
                                  .wait());
    check(before.len() == 0, "clean Order business database");
    for (std::size_t index = 0; index < numbers.size(); ++index) {
        auto& order = Q.customerOrders()
                          .comment("Construct a retained Order fixture root")
                          .purpose("Prepare an audited business order")
                          .newEntity(user_context);
        order.updateCommercePlatformId(1);
        order.updateOrderStatusToDraft();
        order.updateOrderNumber(numbers[index]);
        order.updateBuyerReference("BUYER-A");
        order.updateCurrencyCode("USD");
        order.updateTotalMinor(3850);
        if (index == 1) {
            order.updateOrderNote(std::nullopt);
        } else {
            order.updateOrderNote(
                std::optional<teaql::String>(std::in_place,
                                             index == 0 ? "Leave at reception" : "",
                                             user_context.memory_resource()));
        }
        const auto& saved = domain::require_value(
            domain::AuditedSaveExt<domain::CustomerOrder>::save(
                std::move(order).audit_as("Seed one retained Order root"), user_context)
                .wait());
        const auto id = domain::E::customerOrder(saved).getId().unwrap();
        check(id > 0, "positive Order ID in its own entity scope");
        for (int item_index = 0; item_index < 2; ++item_index) {
            auto& item = Q.orderItems()
                             .comment("Construct the retained notebook or pen line")
                             .purpose("Seed an explicit child under the saved order")
                             .newEntity(user_context);
            item.updateCustomerOrderId(id);
            item.updateSkuCode(item_index == 0 ? "SKU-NOTEBOOK" : "SKU-PEN");
            item.updateProductName(item_index == 0 ? "Notebook" : "Pen");
            item.updateQuantity(item_index == 0 ? 2 : 3);
            item.updateUnitPriceMinor(item_index == 0 ? 1250 : 450);
            item.updateLineTotalMinor(item_index == 0 ? 2500 : 1350);
            domain::require_value(
                domain::AuditedSaveExt<domain::OrderItem>::save(
                    std::move(item).audit_as("Seed one retained Order line"), user_context)
                    .wait());
        }
    }
}

void verify_initial(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& rows = domain::require_value(
        Q.customerOrders()
            .selectSelfFields()
            .selectOrderItemListWith(Q.orderItems().selectSelfFields().orderByIdAsc().limit(10))
            .orderByOrderNumberAsc()
            .limit(10)
            .comment("Read the three Order fixture roots and lines")
            .purpose("Verify independent initial fixture arithmetic and loaded states")
            .executeForList(user_context)
            .wait());
    check(rows.len() == 3, "three fixture orders");
    for (std::size_t index = 0; index < numbers.size(); ++index) {
        auto E = domain::E::customerOrder(rows[index]);
        check(E.getOrderNumber().unwrap() == numbers[index], "stable fixture order number");
        check(E.getTotalMinor().unwrap() == 3850, "initial order total 3850");
        check(E.getOrderItemList().size().unwrap() == 2, "two loaded lines per order");
        auto lines = E.getOrderItemList();
        check(lines.get(0).getLineTotalMinor().unwrap() +
                      lines.get(1).getLineTotalMinor().unwrap() ==
                  3850,
              "line sum matches initial order total");
    }
    check(domain::E::customerOrder(rows[0]).getOrderNote().unwrap() == "Leave at reception",
          "nonempty note retained");
    check(domain::E::customerOrder(rows[1]).getOrderNote().isNull(), "NULL note retained");
    check(domain::E::customerOrder(rows[2]).getOrderNote().unwrap()->empty(),
          "empty note retained");
    const auto& projected =
        domain::require_value(Q.customerOrdersMinimal()
                                  .selectOrderNumber()
                                  .limit(1)
                                  .comment("Deliberately omit the note projection")
                                  .purpose("Distinguish NotLoaded from NULL and empty text")
                                  .executeForOne(user_context)
                                  .wait());
    check(projected.has_value(), "reduced Order projection exists");
    check(domain::E::customerOrder(*projected).getOrderNote().tryEval().isErr(),
          "omitted note is NotLoaded");
    const auto& top = domain::require_value(
        Q.customerOrders()
            .selectOrderNumber()
            .selectOrderItemListWith(
                Q.orderItems().selectSelfFields().orderByLineTotalMinorDesc().orderByIdAsc().limit(
                    1))
            .orderByOrderNumberAsc()
            .limit(10)
            .comment("Select the most valuable line for each order")
            .purpose("Verify a per-parent limit across multiple parents")
            .executeForList(user_context)
            .wait());
    check(top.len() == 3, "Top-N retains all three parents");
    for (const auto& order : top.data) {
        auto lines = domain::E::customerOrder(order).getOrderItemList();
        check(lines.size().unwrap() == 1, "one Top-N line per parent");
        check(lines.first().getSkuCode().unwrap() == "SKU-NOTEBOOK", "Top-N selects notebook");
    }
}

void mutate(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& current =
        domain::require_value(Q.customerOrders()
                                  .selectSelfFields()
                                  .withOrderNumberIs(numbers[0])
                                  .limit(1)
                                  .comment("Load the first order's authoritative scalar snapshot")
                                  .purpose("Prepare a graph edit with its original version")
                                  .executeForOne(user_context)
                                  .wait());
    check(current.has_value(), "graph edit root exists");
    auto& edited = user_context.make<domain::CustomerOrder>(*current);
    auto& stale = user_context.make<domain::CustomerOrder>(*current);
    const auto id = domain::E::customerOrder(*current).getId().unwrap();
    const auto& pen =
        domain::require_value(Q.orderItems()
                                  .selectSelfFields()
                                  .withCustomerOrderIs(id)
                                  .withSkuCodeIs("SKU-PEN")
                                  .limit(1)
                                  .comment("Load the complete pen line for explicit removal")
                                  .purpose("Preserve child identity and optimistic version")
                                  .executeForOne(user_context)
                                  .wait());
    check(pen.has_value(), "removed child exists");
    auto& removed = user_context.make<domain::OrderItem>(*pen);
    removed.markForDeletion();
    edited.updateTotalMinor(2500);
    edited.updateOrderStatusToConfirmed();
    domain::require_value(edited.includePendingMutationsFrom(removed));
    const auto& saved = domain::require_value(
        domain::AuditedSaveExt<domain::CustomerOrder>::save(
            std::move(edited).audit_as("Confirm the order after explicitly removing the pen line"),
            user_context)
            .wait());
    check(domain::E::customerOrder(saved).getTotalMinor().unwrap() == 2500,
          "graph edit returned total 2500");
    stale.updateTotalMinor(9999);
    const auto& conflict =
        domain::AuditedSaveExt<domain::CustomerOrder>::save(
            std::move(stale).audit_as("Verify stale Order update rejection"), user_context)
            .wait();
    check(!conflict && conflict.error().kind() == teaql::RuntimeError::Kind::OptimisticLockConflict,
          "stale Order edit rejected as optimistic conflict");
}

void verify_final(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& rows = domain::require_value(
        Q.customerOrders()
            .selectSelfFields()
            .selectOrderItemListWith(Q.orderItems().selectSelfFields().orderByIdAsc().limit(10))
            .orderByOrderNumberAsc()
            .limit(10)
            .comment("Reload the persisted order graph after mutation or process restart")
            .purpose("Verify the changed root and independently visible children")
            .executeForList(user_context)
            .wait());
    check(rows.len() == 3, "three roots after graph edit");
    check(domain::E::customerOrder(rows[0]).getTotalMinor().unwrap() == 2500,
          "persisted root total 2500");
    check(domain::E::customerOrder(rows[0]).getOrderStatusId().unwrap() == 1002,
          "persisted confirmed status");
    check(domain::E::customerOrder(rows[0]).getOrderItemList().size().unwrap() == 1,
          "removed child hidden");
    check(domain::E::customerOrder(rows[1]).getOrderItemList().size().unwrap() == 2,
          "other parent's children intact");
    check(domain::E::customerOrder(rows[2]).getOrderItemList().size().unwrap() == 2,
          "third parent's children intact");
    const auto& page =
        domain::require_value(Q.customerOrders()
                                  .selectOrderNumber()
                                  .orderByOrderNumberAsc()
                                  .comment("Load the second Order page and exact count")
                                  .purpose("Display stable Order pagination")
                                  .executeForPage(user_context, 1, 1)
                                  .wait());
    check(page.len() == 1 && page.total_count.value() == 3, "Order page exact total");
    check(domain::E::customerOrder(page[0]).getOrderNumber().unwrap() == numbers[1],
          "Order page boundary");
    const auto& empty = domain::require_value(Q.customerOrders()
                                                  .orderByOrderNumberAsc()
                                                  .comment("Load an Order page beyond the end")
                                                  .purpose("Preserve exact count on an empty page")
                                                  .executeForPage(user_context, 99, 1)
                                                  .wait());
    check(empty.len() == 0 && empty.total_count.value() == 3, "empty Order page retains count");
}

int main(int argc, char** argv) {
    try {
        if (argc != 3) {
            throw std::invalid_argument("usage: teaql_console seed|readback DATABASE_PATH");
        }
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::setup(user_context, argv[2]);
        domain::require_value(user_context.ensure_schema().wait());
        if (std::string_view(argv[1]) == "seed") {
            seed(user_context);
            verify_initial(user_context);
            mutate(user_context);
        } else if (std::string_view(argv[1]) != "readback") {
            throw std::invalid_argument("unknown phase");
        }
        verify_final(user_context);
        std::cout << "ORDER_CPP_OK " << argv[1] << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "ORDER_CPP_FAILED " << error.what() << '\n';
        return 1;
    }
}
