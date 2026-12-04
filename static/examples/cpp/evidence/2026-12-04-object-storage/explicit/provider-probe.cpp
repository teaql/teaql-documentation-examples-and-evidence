#include <school_management_service.hpp>
#include "file_store.hpp"
#include <algorithm>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>

void check(bool condition, const char* message) {
    if (!condition) {
        throw std::runtime_error(message);
    }
    std::cout << "PASS " << message << '\n';
}

int main(int argc, char** argv) {
    try {
        check(argc == 4, "usage: storage_provider init|read STORE INPUT");
        const std::string phase = argv[1];
        check(phase == "init" || phase == "read", "known provider phase");
        const std::filesystem::path root = argv[2];
        if (phase == "init") {
            storage_demo::FileStore::prepare(root);
        }
        std::ifstream input(argv[3], std::ios::binary);
        check(bool(input), "real input byte fixture opens");
        const std::vector<std::uint8_t> expected{std::istreambuf_iterator<char>(input), {}};
        input.close();
        storage_demo::Counts counts;
        teaql::GlobalContext global;
        auto& provider = global.make<storage_demo::FileStore>(root, counts);
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        user_context.with_active_root("platform", 1).with_user_identifier("fixture-alice");
        auto missing = user_context.object_storage("Inspect explicit provider registration");
        check(!missing && missing.error().code == teaql::StorageErrorCode::NotConfigured,
              "provider must be explicitly installed");
        user_context.set_object_storage(global, provider);
        auto storage_result =
            user_context.object_storage("Transfer the synthetic file-store fixture");
        check(bool(storage_result), "configured checked storage facade");
        const auto& storage = storage_result.value();
        auto key = teaql::ObjectKey::create(user_context.memory_resource(),
                                            "school/1/alice/provider-probe.bin");
        check(bool(key), "validated logical object key");
        if (phase == "init") {
            auto options = teaql::PutOptions::create(
                user_context.memory_resource(), expected.size(), teaql::WriteMode::CreateOnly);
            check(bool(options), "declared byte count accepted");
            const auto& saved = storage.put_bytes(key.value(), expected, options.value()).wait();
            check(bool(saved) && saved.value().size == expected.size(),
                  "real file bytes and catalog committed");
        }
        const auto& actual = storage.get_bytes(key.value(), storage_demo::fixture_limit).wait();
        check(
            bool(actual) && actual.value().size() == expected.size() &&
                std::equal(
                    actual.value().begin(), actual.value().end(), expected.begin(), expected.end()),
            "actual storage stream returns exact original bytes");
        const auto& metadata = storage.head(key.value()).wait();
        check(bool(metadata) && metadata.value() && metadata.value()->size == expected.size(),
              "persisted catalog metadata agrees");
        auto options = teaql::ReadUrlOptions::create(user_context.memory_resource(), {30, 0});
        check(bool(options), "read URL option value accepted independently of adapter");
        const auto& url = storage.get_read_url(key.value(), options.value()).wait();
        check(!url && url.error().code == teaql::StorageErrorCode::Unsupported,
              "local adapter explicitly does not issue HTTP URLs");
        auto bob_owner = global.make_user_context();
        auto& bob_context = *bob_owner;
        bob_context.with_active_root("platform", 1).with_user_identifier("fixture-bob");
        bob_context.set_object_storage(global, provider);
        const auto before = counts.sql;
        auto bob_storage =
            bob_context.object_storage("Check current synthetic actor before storage I/O");
        auto bob_key = teaql::ObjectKey::create(bob_context.memory_resource(),
                                                "school/1/alice/provider-probe.bin");
        const auto& denied =
            bob_storage.value().get_bytes(bob_key.value(), storage_demo::fixture_limit).wait();
        check(!denied && denied.error().code == teaql::StorageErrorCode::AccessDenied &&
                  counts.sql == before,
              "other native actor denied before catalog lookup");
        check(counts.active == 0 && counts.opened == counts.closed,
              "all adapter streaming and staging handles closed before Context exit");
        std::cout << "REAL_FILE_PROVIDER_OK " << phase << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "REAL_FILE_PROVIDER_FAILED " << error.what() << '\n';
        return 1;
    }
}
