// Native configuration/callback/rollback probe only. No document token is issued or accepted.
#include <order_workflow_service.hpp>
#include <teaql/runtime/document_round_trip.hpp>
#include <teaql/runtime/transaction.hpp>
#include <teaql/provider_sqlite/provider.hpp>
#include <sqlite3.h>
#include <array>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string_view>
#include <utility>
namespace domain = order_workflow_service;

void check(bool ok, std::string_view label) {
    if (!ok) {
        throw std::runtime_error(std::string(label));
    }
    std::cout << "PASS " << label << '\n';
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

template <class T>
struct Ready {
    using allocator_type = teaql::Allocator;
    std::optional<T> value;

    Ready(std::allocator_arg_t, teaql::Allocator, T&& v) : value(std::move(v)) {}

    std::optional<T> poll(teaql::WakeSignal&) {
        auto v = std::move(value);
        value.reset();
        return v;
    }

    void finish_and_wait() noexcept {
        value.reset();
    }

    void cancel_and_wait() noexcept {
        value.reset();
    }
};

class ProbeService final : public teaql::ContextBoundDocumentService {
    teaql::Memory memory_;
    teaql::UserContext& execution_context_;
    mutable domain::query_factory factory_;
    teaql::Ref<teaql::SqliteConnection> connection_;

    const domain::CustomerOrder& load(const teaql::UserContext& user_context) const {
        check(memory_ == user_context.memory_resource() && &execution_context_ == &user_context,
              "service executes only in its assembly Context");
        const auto& row = domain::require_value(
            factory_.customerOrders()
                .selectSelfFields()
                .withIdIs(1)
                .withCommercePlatformIs(1)
                .withBuyerReferenceIs("BUYER-A")
                .limit(1)
                .comment("Read complete authoritative Order through const document callback")
                .purpose("Verify prepared generated query preserves trusted service Context")
                .executeForOne(execution_context_)
                .wait());
        check(bool(row), "const document callback loads authorized complete Order");
        return *row;
    }

public:
    using allocator_type = teaql::Allocator;

    ProbeService(std::allocator_arg_t,
                 teaql::Allocator a,
                 teaql::UserContext& assembly,
                 teaql::Ref<teaql::SqliteConnection> connection)
        : memory_(a.resource()), execution_context_(assembly),
          factory_(assembly.queries<domain::query_factory>()), connection_(connection) {}

    teaql::AsyncOperation<teaql::DocumentResult<teaql::ContextualDocument>>&
    open_document(const teaql::UserContext& user_context,
                  const teaql::TrustedReferencePrincipal&,
                  teaql::DocumentOpenRequest) const override {
        check(domain::E::customerOrder(load(user_context)).getVersion().unwrap() == 1,
              "callback sees original optimistic version");
        using Output = teaql::DocumentResult<teaql::ContextualDocument>;
        return teaql::make_operation<Output, Ready<Output>>(
            memory_, Output::err(memory_, teaql::DocumentRoundTripError::configuration()));
    }

    teaql::AsyncOperation<teaql::DocumentResult<teaql::AcceptedContextualDocument>>&
    accept_document(const teaql::UserContext& user_context,
                    const teaql::TrustedReferencePrincipal&,
                    teaql::DocumentAcceptRequest) const override {
        const auto& loaded = load(user_context);
        auto& edited = user_context.make<domain::CustomerOrder>(loaded);
        edited.updateOrderNote(std::optional<teaql::String>{
            std::in_place, "Synthetic rolled-back document callback", memory_});
        using Saved = teaql::Result<domain::CustomerOrder, teaql::RuntimeError>;
        using Scope = teaql::TransactionScope<domain::ServiceRuntimeExecutor>;
        bool saved_in_transaction = false;
        const auto& result =
            user_context
                .execute_in_transaction<
                    domain::ServiceRuntimeExecutor,
                    domain::CustomerOrder>([&](const Scope& scope)
                                               -> teaql::AsyncOperation<Saved>& {
                    auto& saved = scope.save_audited(std::move(edited).audit_as(
                        "Verify generated save participates in document service rollback"));
                    if (!saved.wait()) {
                        return saved;
                    }
                    saved_in_transaction = true;
                    check(domain::E::customerOrder(saved.wait().value()).getVersion().unwrap() == 2,
                          "generated save really executes before forced rollback");
                    check(sqlite3_get_autocommit(user_context.get(connection_).native_handle()) ==
                              0,
                          "generated scope uses the explicitly supplied native SQLite connection");
                    {
                        sqlite3_stmt* raw = nullptr;
                        const auto prepared = sqlite3_prepare_v2(
                            user_context.get(connection_).native_handle(),
                            "SELECT version,order_note FROM customer_order_data WHERE id=1",
                            -1,
                            &raw,
                            nullptr);
                        std::unique_ptr<sqlite3_stmt, decltype(&sqlite3_finalize)> statement(
                            raw, sqlite3_finalize);
                        check(prepared == SQLITE_OK && sqlite3_step(statement.get()) == SQLITE_ROW,
                              "supplied connection reads actual uncommitted generated row");
                        const auto* note =
                            reinterpret_cast<const char*>(sqlite3_column_text(statement.get(), 1));
                        check(
                            sqlite3_column_type(statement.get(), 0) == SQLITE_INTEGER &&
                                sqlite3_column_int64(statement.get(), 0) == 2 && note &&
                                std::string_view(note, sqlite3_column_bytes(statement.get(), 1)) ==
                                    "Synthetic rolled-back document callback",
                            "uncommitted physical version and note match the generated save");
                    }
                    return teaql::make_operation<Saved, Ready<Saved>>(
                        memory_,
                        Saved::err(memory_,
                                   teaql::RuntimeError::event(
                                       memory_, "Synthetic forced document callback rollback")));
                })
                .wait();
        check(saved_in_transaction, "rollback probe requires an actual successful generated save");
        check(!result, "forced callback error reaches transaction boundary");
        check(sqlite3_get_autocommit(user_context.get(connection_).native_handle()) == 1,
              "transaction scope releases supplied connection after rollback");
        using Output = teaql::DocumentResult<teaql::AcceptedContextualDocument>;
        return teaql::make_operation<Output, Ready<Output>>(
            memory_, Output::err(memory_, teaql::DocumentRoundTripError::configuration()));
    }
};

int main(int argc, char** argv) {
    try {
        check(argc == 2, "usage: document_bridge_probe NEW_DATABASE");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        auto connection = user_context.make_resource_ref<teaql::SqliteConnection>(argv[1]);
        domain::require_value(domain::serviceRuntimeFromConnection(user_context, connection));
        domain::require_value(user_context.ensure_schema().wait());
        user_context.with_user_identifier("fixture-alice");
        seed(user_context);
        auto principal = teaql::TrustedReferencePrincipal::create(user_context.memory_resource(),
                                                                  "fixture-auth",
                                                                  "fixture-alice",
                                                                  "commerce_platform",
                                                                  1);
        check(bool(principal), "validated synthetic trusted principal");
        user_context.set_trusted_reference_principal(principal.value());
        auto& service = user_context.make<ProbeService>(user_context, connection);
        user_context.set_context_bound_document_service(user_context, service);
        auto request = teaql::DocumentOpenRequest::create(user_context.memory_resource(),
                                                          "CustomerOrder",
                                                          "ORD-2026-1001",
                                                          "probe-const-bridge",
                                                          teaql::ReferenceLifetime(300, 0));
        check(bool(request), "validated document request for callback probe");
        const auto& opened = user_context.open_document(std::move(request.value())).wait();
        check(!opened && opened.error().code() == "ROUND_TRIP_REFERENCE_CONFIGURATION_INVALID",
              "prototype explicitly reports incomplete document protocol");
        const teaql::Json empty(user_context.memory_resource(),
                                teaql::Json::Object(user_context.memory_resource()));
        teaql::SubmittedContextualDocument submitted(
            std::allocator_arg,
            teaql::Allocator(user_context.memory_resource()),
            "ORD-2026-1001",
            "probe-placeholder",
            "probe-command",
            empty);
        auto acceptance = teaql::DocumentAcceptRequest::create(
            user_context.memory_resource(), "CustomerOrder", "probe-const-bridge", submitted);
        check(bool(acceptance), "validated callback probe request shape");
        const auto& rejected = user_context.accept_document(std::move(acceptance.value())).wait();
        check(!rejected && rejected.error().code() == "ROUND_TRIP_REFERENCE_CONFIGURATION_INVALID",
              "prototype never returns a successful secure document");
        std::cout << "CONNECTION_CONST_QUERY_AUDITED_ROLLBACK_PROBE_OK_NOT_DOCUMENT_ACCEPTANCE\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "DOCUMENT_BRIDGE_PROBE_FAILED " << error.what() << '\n';
        return 1;
    }
}
