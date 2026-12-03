#include <school_management_service.hpp>
#include <teaql/runtime/runtime_logging.hpp>
#include <cstdlib>
#include <iostream>
#include <stdexcept>
#include <string>
#include <string_view>

namespace domain = school_management_service;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

int main(int argc, char** argv) {
    try {
        if (argc != 2) {
            throw std::invalid_argument("usage: teaql_school_configuration logging|environment");
        }
        teaql::GlobalContext global;
        if (std::string_view(argv[1]) == "logging") {
            auto& options = global.make<teaql::RuntimeLoggingOptions>();
            options.log_name.emplace("code-name", global.memory_resource());
            options.log_format.emplace("human", global.memory_resource());
            options.model_names.emplace_back("school");
            auto owner = global.make_user_context(options);
            const auto& logger = owner->runtime_logger();
            check(logger.log_name == "code-name",
                  "application log name overrides environment and model name");
            check(logger.log_format == "human", "application format overrides environment");
            check(logger.max_size == 50 * 1024 * 1024, "default maximum size is 50 MiB");
            check(logger.max_files == 7, "default retention is seven backups");
        } else if (std::string_view(argv[1]) == "environment") {
            auto owner = global.make_user_context();
            auto& user_context = *owner;
            const auto name = std::string(domain::DATABASE_URL_ENV);
            std::cout << "DATABASE_VARIABLE " << name << '\n';
            unsetenv(name.c_str());
            auto missing = domain::ServiceRuntimeConfig::fromEnv(user_context);
            check(!missing, "unset database URL returns configuration error");
            setenv(name.c_str(), "", 1);
            auto empty = domain::ServiceRuntimeConfig::fromEnv(user_context);
            check(bool(empty) && empty.value().databaseUrl().empty(),
                  "empty environment value retained by config reader");
            setenv(name.c_str(), "sqlite::memory:", 1);
            auto first = domain::ServiceRuntimeConfig::fromEnv(user_context);
            check(bool(first) && first.value().databaseUrl() == "sqlite::memory:",
                  "first environment URL read");
            setenv(name.c_str(), "sqlite://second.sqlite?mode=ro", 1);
            auto second = domain::ServiceRuntimeConfig::fromEnv(user_context);
            check(bool(second) && second.value().databaseUrl() == "sqlite://second.sqlite?mode=ro",
                  "subsequent environment reads are not cached");
            check(first.value().databaseUrl() == "sqlite::memory:",
                  "previous config retains its own value");
            setenv(name.c_str(), "sqlite::memory:", 1);
            auto runtime = domain::serviceRuntimeFromEnv(user_context);
            check(bool(runtime), "environment entry configures SQLite executor");
            domain::require_value(user_context.ensure_schema().wait());
            auto Q = user_context.queries<domain::query_factory>();
            const auto& roots = domain::require_value(
                Q.platforms()
                    .limit(2)
                    .comment("Read bootstrap after environment-based runtime configuration")
                    .purpose("Verify serviceRuntimeFromEnv plus explicit schema initialization")
                    .executeForList(user_context)
                    .wait());
            check(roots.len() == 1, "environment runtime bootstrap is queryable");
        } else {
            throw std::invalid_argument("unknown configuration mode");
        }
        std::cout << "SCHOOL_CPP_CONFIGURATION_OK\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_CONFIGURATION_FAILED " << error.what() << '\n';
        return 1;
    }
}
