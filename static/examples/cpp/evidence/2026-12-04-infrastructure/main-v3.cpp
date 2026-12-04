#include <school_management_service.hpp>
#include <teaql/runtime/data_store.hpp>
#include <teaql/runtime/http.hpp>
#include <teaql/runtime/locking.hpp>
#include <teaql/runtime/telemetry.hpp>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <limits>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <thread>
#include <utility>
#include <variant>

namespace domain = school_management_service;
constexpr std::string_view cache_key =
    "School:platform=1:actor=cache-reader:locale=en:active=true:count:revision=fixture-v4";
constexpr std::string_view name_key =
    "School:platform=1:actor=cache-reader:locale=en:active=true:first-name:revision=fixture-v4";

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

void require_fixture_cache_scope(teaql::UserContext& user_context) {
    const auto root = user_context.require_active_root("platform");
    if (!root || root.value().get().id != 1 ||
        user_context.user_identifier() != std::optional<std::string_view>("cache-reader")) {
        throw std::runtime_error("Untrusted fixture cache scope");
    }
}

class ObservedStore final : public teaql::DataStore {
public:
    using allocator_type = teaql::Allocator;
    mutable std::size_t reads = 0;

    ObservedStore(std::allocator_arg_t, teaql::Allocator, teaql::InMemoryDataStore& inner)
        : inner_(inner) {}

    teaql::AsyncOperation<std::optional<teaql::Value>>&
    get(teaql::Memory memory, std::string_view key) const override {
        ++reads;
        return inner_.get(memory, key);
    }

    teaql::AsyncOperation<std::monostate>&
    put(teaql::Memory memory, std::string_view key, teaql::Value value,
        std::optional<std::uint64_t> seconds) const override {
        return inner_.put(memory, key, std::move(value), seconds);
    }

    teaql::AsyncOperation<std::monostate>&
    remove(teaql::Memory memory, std::string_view key) const override {
        return inner_.remove(memory, key);
    }

private:
    teaql::InMemoryDataStore& inner_;
};

std::optional<std::int64_t> cached_count(teaql::UserContext& user_context,
                                       std::string_view key) {
    require_fixture_cache_scope(user_context);
    const auto& value = user_context.get_in_store(key).wait();
    if (!value) {
        return std::nullopt;
    }
    check(std::holds_alternative<std::int64_t>(value->data), "cached value preserves its integer carrier");
    return std::get<std::int64_t>(value->data);
}

std::int64_t authorized_count(teaql::UserContext& user_context) {
    const auto root = user_context.require_active_root("platform");
    check(root && root.value().get().id == 1 &&
              user_context.user_identifier() == std::optional<std::string_view>("cache-reader"),
          "application checks its trusted fixture actor and root before loading or caching");
    auto Q = user_context.queries<domain::query_factory>();
    const auto& rows = domain::require_value(
        Q.schools()
            .selectSelfFields()
            .withPlatformIs(1)
            .whichAreActive()
            .orderByIdAsc()
            .limit(5)
            .comment("Read the authorized active School fixture for the local cache")
            .purpose("Cache only the scoped School count after checking trusted metadata")
            .executeForList(user_context)
            .wait());
    check(rows.len() == 4, "the real bounded SQLite query returns four active schools");
    const auto name = domain::E::school(rows[0]).getName().unwrap();
    (void)user_context.put_in_store(name_key, name, std::nullopt).wait();
    return static_cast<std::int64_t>(rows.len());
}

void overflow_control() {
    teaql::GlobalContext global;
    auto owner = global.make_user_context();
    auto& user_context = *owner;
    auto& store = user_context.make<teaql::InMemoryDataStore>();
    user_context.set_data_store(user_context, store);
    bool rejected = false;
    try {
        (void)user_context.put_in_store("overflow", std::int64_t(1),
                                       std::numeric_limits<std::uint64_t>::max()).wait();
    } catch (const std::out_of_range&) {
        rejected = true;
    }
    check(rejected, "overflowing unsigned-seconds TTL is rejected");
    bool poisoned = false;
    try {
        (void)user_context.get_in_store("overflow").wait();
    } catch (const std::logic_error& error) {
        poisoned = std::string_view(error.what()) == "DataStore lock poisoned";
    }
    check(poisoned, "overflow preserves the source-defined poisoned-store failure");
}

int main(int argc, char** argv) {
    std::cout.setf(std::ios::unitbuf);
    try {
        check(argc == 2, "usage: teaql_infrastructure DATABASE");
        teaql::GlobalContext global;
        auto& inner = global.make<teaql::InMemoryDataStore>();
        auto& store = global.make<ObservedStore>(inner);
        auto first_owner = global.make_user_context();
        auto second_owner = global.make_user_context();
        auto& first = *first_owner;
        auto& second = *second_owner;
        for (auto* user_context : {&first, &second}) {
            domain::configureRuntime(*user_context, argv[1]);
            user_context->with_active_root("platform", 1);
            user_context->set_user_identifier("cache-reader");
            check(user_context->runtime_telemetry().is_noop(), "default runtime telemetry is a no-op, not an exporter");
            const auto http = user_context->http_requests();
            check(!http && http.error() == teaql::HttpFailure::ProfileNotConfigured,
                  "an HTTP SPI does not implicitly configure a transport profile");
        }
        check(!first.get_resource<teaql::DataStore>(), "the generic DataStore is not installed by generated SQLite configuration");
        (void)first.put_in_store(cache_key, std::int64_t(99), std::nullopt).wait();
        check(!cached_count(first, cache_key), "an unconfigured put is acknowledged without storing a value");
        check(!cached_count(second, cache_key), "unconfigured store reads are misses in both contexts");
        check(!first.get_resource<teaql::RemoteLockProvider>() &&
                  !second.get_resource<teaql::RemoteLockProvider>(),
              "no concrete remote lock provider is installed");
        check(first.try_remote_lock("same-unconfigured-key", 0, 100).wait() &&
                  second.try_remote_lock("same-unconfigured-key", 0, 100).wait(),
              "unconfigured remote lock acknowledges both contexts and provides no exclusion");
        check(first.unlock_remote("same-unconfigured-key").wait(),
              "unconfigured remote unlock is also an acknowledgement");

        first.set_data_store(global, store);
        second.set_data_store(global, store);
        check(!cached_count(first, cache_key), "the new process-local store starts empty");
        check(first.try_local_lock(cache_key, 0, 0), "first context acquires the local loader lock");
        check(!second.try_local_lock(cache_key, 0, 0), "second context cannot acquire another owner's local lock");
        second.unlock_local(cache_key);
        check(!second.try_local_lock(cache_key, 0, 0), "a different owner's unlock does not release the key");
        const auto count = authorized_count(first);
        (void)first.put_in_store(cache_key, count, std::nullopt).wait();
        check(cached_count(second, cache_key) == count, "explicit Global-owned DataStore is shared by checked registration");
        check(!cached_count(second, "School:platform=2:actor=cache-reader:locale=en:active=true:count:revision=fixture-v4"),
              "another tenant key cannot read this cache entry");
        check(!cached_count(second, "School:platform=1:actor=another-reader:locale=en:active=true:count:revision=fixture-v4"),
              "another actor key cannot read this cache entry");
        const auto reads_before_actor = store.reads;
        second.set_user_identifier("forged-cache-actor");
        bool actor_rejected = false;
        try {
            (void)cached_count(second, cache_key);
        } catch (const std::runtime_error& error) {
            actor_rejected = std::string_view(error.what()) == "Untrusted fixture cache scope";
        }
        check(actor_rejected && store.reads == reads_before_actor,
              "forged actor with the exact cached key is rejected before backend lookup");
        second.set_user_identifier("cache-reader");
        first.unlock_local(cache_key);
        check(second.try_local_lock(cache_key, 0, 0), "explicit owner unlock lets the next context acquire");
        second.unlock_local(cache_key);

        (void)first.put_in_store("zero-seconds", count, std::uint64_t(0)).wait();
        (void)first.put_in_store("one-second", count, std::uint64_t(1)).wait();
        check(cached_count(second, "one-second") == count, "a positive one-second TTL initially retains the entry");
        (void)first.put_in_store("replacement", count, std::uint64_t(1)).wait();
        (void)first.put_in_store("replacement", count+1, std::nullopt).wait();
        std::this_thread::sleep_for(std::chrono::milliseconds(1100));
        check(!cached_count(second, "zero-seconds"), "zero-seconds TTL expires instead of disabling expiry");
        check(!cached_count(second, "one-second"), "positive TTL expires after the observed wait");
        check(cached_count(second, "replacement") == count+1, "replacement with nullopt removes the previous expiry");
        check(cached_count(second, cache_key) == count, "nullopt retention survives the same wait");
        check(first.try_local_lock("leased", 0, 500), "local lease uses millisecond expiry");
        check(!second.try_local_lock("leased", 0, 0), "the live local lease excludes another owner");
        std::this_thread::sleep_for(std::chrono::milliseconds(550));
        check(second.try_local_lock("leased", 0, 0), "another owner acquires after lease expiry");
        first.unlock_local("leased");
        auto third_owner = global.make_user_context();
        auto& third = *third_owner;
        check(!third.try_local_lock("leased", 0, 0), "expired owner cannot unlock the replacement owner's lease");
        second.unlock_local("leased");
        check(third.try_local_lock("leased", 0, 0), "replacement owner can explicitly release its lease");
        third.unlock_local("leased");
        third.with_active_root("platform", 2);
        third.set_user_identifier("cache-reader");
        third.set_data_store(global, store);
        const auto reads_before_root = store.reads;
        bool root_rejected = false;
        try {
            (void)cached_count(third, cache_key);
        } catch (const std::runtime_error& error) {
            root_rejected = std::string_view(error.what()) == "Untrusted fixture cache scope";
        }
        check(root_rejected && store.reads == reads_before_root,
              "forged root with the exact cached key is rejected before backend lookup");
        check(first.try_local_lock("retained-after-close", 0, 0),
              "a zero-expiry local lease remains explicitly owned until released");
        first.close();
        check(!second.try_local_lock("retained-after-close", 0, 0),
              "closing the owner Context does not silently release its non-expiring local lease");
        check(cached_count(second, cache_key) == count, "Global-owned copied cache value survives the originating UserContext close");
        {
            require_fixture_cache_scope(second);
            const auto& retained = second.get_in_store(name_key).wait();
            check(retained && std::holds_alternative<teaql::String>(retained->data) &&
                      std::get<teaql::String>(retained->data) == "Riverside Primary School" &&
                      retained->memory_resource() == second.memory_resource(),
                  "cached School text is copied into the reader Context after the source closes");
        }
        (void)second.clear_in_store(cache_key).wait();
        check(!cached_count(second, cache_key), "explicit cache invalidation produces a miss");
        overflow_control();
        std::cout << "INFRASTRUCTURE_BOUNDARIES_OK\n";
    } catch (const std::exception& error) {
        std::cerr << "INFRASTRUCTURE_BOUNDARIES_FAIL " << error.what() << '\n';
        return 1;
    }
}
