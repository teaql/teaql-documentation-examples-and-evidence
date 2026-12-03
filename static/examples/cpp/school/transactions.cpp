#include <school_management_service.hpp>
#include <teaql/runtime/event.hpp>
#include <teaql/runtime/transaction.hpp>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>

namespace domain = school_management_service;
using Scope = teaql::TransactionScope<domain::ServiceRuntimeExecutor>;
using Saved = teaql::Result<domain::School, teaql::RuntimeError>;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

class AuditProbe final : public teaql::SafeAuditEventSink {
public:
    using allocator_type = teaql::Allocator;
    mutable std::size_t calls = 0;
    bool fail = false;

    AuditProbe(std::allocator_arg_t, teaql::Allocator) {}

    teaql::RuntimeHookResult on_safe_event(teaql::Memory memory,
                                           const teaql::UserContext&,
                                           const teaql::SafeAuditEvent&) const override {
        ++calls;
        if (fail) {
            return teaql::RuntimeHookResult::err(
                memory, teaql::RuntimeError::event(memory, "Synthetic delivery failure"));
        }
        return teaql::RuntimeHookResult::ok(memory, {});
    }
};

// This operation deliberately fails after a successful provider Save to exercise
// enclosing rollback. It retains the caller's original pending ledger for retry.
struct SaveBody {
    using allocator_type = teaql::Allocator;
    const Scope& scope;
    domain::School& entity;
    const AuditProbe& sink;
    std::size_t before;
    bool abort;
    teaql::AsyncOperation<Saved>* pending = nullptr;
    teaql::WakeSignal::Forward forwarding;

    SaveBody(std::allocator_arg_t,
             teaql::Allocator,
             const Scope& scope,
             domain::School& entity,
             const AuditProbe& sink,
             bool abort)
        : scope(scope), entity(entity), sink(sink), before(sink.calls), abort(abort) {}

    std::optional<Saved> poll(teaql::WakeSignal& wake) {
        const auto& user_context = scope.context();
        const auto memory = user_context.memory_resource();
        if (!pending) {
            auto& copy = user_context.make<domain::School>(entity);
            pending =
                &scope.save_audited(std::move(copy).audit_as("Apply an outer transaction edit"));
        }
        forwarding.attach(pending->wake_signal(), wake);
        auto* result = pending->poll();
        if (!result) {
            return {};
        }
        if (!*result) {
            return Saved::err(
                memory,
                teaql::RuntimeError(std::allocator_arg, teaql::Allocator(memory), result->error()));
        }
        check(sink.calls == before, "application audit is deferred inside outer transaction");
        if (abort) {
            return Saved::err(memory, teaql::RuntimeError::event(memory, "Deliberate outer abort"));
        }
        auto& copy = user_context.make<domain::School>(result->value());
        return Saved::ok(memory, std::move(copy));
    }

    void finish_and_wait() noexcept {
        forwarding.reset();
    }

    void cancel_and_wait() noexcept {
        forwarding.reset();
        if (pending) {
            pending->cancel();
        }
    }
};

const domain::School& load(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& value = domain::require_value(
        Q.schools()
            .selectSelfFields()
            .withIdIs(1)
            .limit(1)
            .comment("Load the authoritative transaction fixture")
            .purpose("Compare persistence and optimistic version after each outcome")
            .executeForOne(user_context)
            .wait());
    check(value.has_value(), "transaction target exists");
    return *value;
}

int main(int argc, char** argv) {
    try {
        if (argc != 2) {
            throw std::invalid_argument("usage: teaql_school_transactions DATABASE_PATH");
        }
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::configureRuntime(user_context, argv[1]);
        auto& sink = user_context.make<AuditProbe>();
        user_context.set_custom_event_sink(user_context, sink);
        domain::require_value(user_context.ensure_schema().wait());
        sink.calls = 0;
        const auto& original = load(user_context);
        const auto old_address = std::string(domain::E::school(original).getAddress().unwrap());
        const auto version = domain::E::school(original).getVersion().unwrap();
        auto& edit = user_context.make<domain::School>(original);
        edit.updateAddress("Outer transaction address");
        const auto& rollback =
            user_context
                .execute_in_transaction<domain::ServiceRuntimeExecutor, domain::School>(
                    [&](const Scope& scope) -> teaql::AsyncOperation<Saved>& {
                        return teaql::make_operation<Saved, SaveBody>(
                            user_context.memory_resource(), scope, edit, sink, true);
                    })
                .wait();
        check(!rollback && rollback.error().kind() == teaql::RuntimeError::Kind::Event,
              "deliberate outer abort returns its typed error");
        const auto& unchanged = load(user_context);
        check(domain::E::school(unchanged).getAddress().unwrap() == std::string_view(old_address) &&
                  domain::E::school(unchanged).getVersion().unwrap() == version,
              "rollback preserves stored address and version");
        check(sink.calls == 0, "rollback discards application audit delivery");
        check(bool(edit.changedAddress()), "rollback retains the original pending edit for retry");
        const auto& committed =
            user_context
                .execute_in_transaction<domain::ServiceRuntimeExecutor, domain::School>(
                    [&](const Scope& scope) -> teaql::AsyncOperation<Saved>& {
                        return teaql::make_operation<Saved, SaveBody>(
                            user_context.memory_resource(), scope, edit, sink, false);
                    })
                .wait();
        domain::require_value(committed);
        check(sink.calls == 1, "commit delivers the application audit once");
        check(!edit.changedAddress(), "commit clears the original pending ledger");
        const auto& stored = load(user_context);
        check(domain::E::school(stored).getAddress().unwrap() == "Outer transaction address" &&
                  domain::E::school(stored).getVersion().unwrap() == version + 1,
              "retry commits one version increment");
        sink.fail = true;
        auto& final_edit = user_context.make<domain::School>(stored);
        final_edit.updateAddress("Committed despite audit delivery failure");
        const auto& failed_delivery =
            domain::AuditedSaveExt<domain::School>::save(
                std::move(final_edit).audit_as("Exercise post-commit audit failure"), user_context)
                .wait();
        check(!failed_delivery &&
                  failed_delivery.error().kind() == teaql::RuntimeError::Kind::AuditAfterCommit,
              "failed application sink returns AuditAfterCommit");
        check(sink.calls == 2, "failing sink was invoked exactly once");
        const auto& final_value = load(user_context);
        check(domain::E::school(final_value).getAddress().unwrap() ==
                      "Committed despite audit delivery failure" &&
                  domain::E::school(final_value).getVersion().unwrap() == version + 2,
              "AuditAfterCommit preserves the committed row and version");
        std::cout << "SCHOOL_CPP_TRANSACTIONS_OK\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_TRANSACTIONS_FAILED " << error.what() << '\n';
        return 1;
    }
}
