#include <school_management_service.hpp>
#include <teaql/provider_sqlite/runtime_config.hpp>
#include <cstdlib>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <memory>
#include <sqlite3.h>
#include <stdexcept>
#include <string>
#include <string_view>
#include <type_traits>

namespace domain = school_management_service;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

// Independent, read-only schema inspection, never a business mutation/seed path.
int model_table_count(const std::filesystem::path& file) {
    if (!std::filesystem::exists(file)) {
        return 0;
    }
    sqlite3* raw = nullptr;
    const auto opened = sqlite3_open_v2(file.c_str(), &raw, SQLITE_OPEN_READONLY, nullptr);
    std::unique_ptr<sqlite3, decltype(&sqlite3_close)> connection(raw, sqlite3_close);
    check(opened == SQLITE_OK, "independent read-only SQLite connection opens");
    sqlite3_stmt* raw_statement = nullptr;
    const auto prepared =
        sqlite3_prepare_v2(connection.get(),
                           "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN "
                           "('platform_data','school_type_data','school_data')",
                           -1,
                           &raw_statement,
                           nullptr);
    std::unique_ptr<sqlite3_stmt, decltype(&sqlite3_finalize)> statement(raw_statement,
                                                                         sqlite3_finalize);
    check(prepared == SQLITE_OK && sqlite3_step(statement.get()) == SQLITE_ROW,
          "independent schema inspection returns one count");
    return sqlite3_column_int(statement.get(), 0);
}

void ready(teaql::UserContext& user_context) {
    domain::require_value(user_context.ensure_schema().wait());
    auto Q = user_context.queries<domain::query_factory>();
    const auto& roots = domain::require_value(
        Q.platforms()
            .limit(2)
            .comment("Read the initialized Domain Root after explicit readiness")
            .purpose("Verify actual provider and bootstrap rather than module registration alone")
            .executeForList(user_context)
            .wait());
    check(roots.len() == 1, "exactly one initialized Domain Root");
    const auto& types =
        domain::require_value(Q.schoolTypes()
                                  .limit(3)
                                  .comment("Read the reconciled SchoolType constants")
                                  .purpose("Verify complete bootstrap population after readiness")
                                  .executeForList(user_context)
                                  .wait());
    check(types.len() == 2, "exactly two initialized constants");
}

int main(int argc, char** argv) {
    try {
        check(argc == 3, "usage: teaql_school_schema_startup MODE OWNED_PATH");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        const auto environment_name = std::string(domain::DATABASE_URL_ENV);
        const auto mode = std::string_view(argv[1]);
        const auto file = std::filesystem::absolute(argv[2]);
        check(!std::filesystem::exists(file), "new owned probe path");
        if (mode == "missing" || mode == "non-unicode") {
            if (mode == "missing") {
                unsetenv(environment_name.c_str());
            } else {
                const char invalid[] = {char(0xff), 0};
                setenv(environment_name.c_str(), invalid, 1);
            }
            const auto result = domain::ServiceRuntimeConfig::fromEnv(user_context);
            using Error = std::remove_cvref_t<decltype(result.error())>;
            check(!result && result.error().kind() == Error::Kind::MissingEnv,
                  "environment failure keeps the typed preparation category");
            const auto* preparation = result.error().preparation_error();
            check(preparation && preparation->environment_name() == environment_name,
                  "configuration error retains the exact model-derived variable name");
            const auto& cause = preparation->environment_error();
            check(cause &&
                      cause->kind() == (mode == "missing"
                                            ? teaql::GeneratedEnvironmentError::Kind::NotPresent
                                            : teaql::GeneratedEnvironmentError::Kind::NotUnicode),
                  "missing and non-Unicode environment causes remain distinct");
            check(!std::filesystem::exists(file),
                  "configuration-reader failure creates no probe database");
        } else if (mode == "empty" || mode == "memory" || mode == "uri-hint") {
            const auto url = mode == "empty"    ? std::string()
                             : mode == "memory" ? std::string("sqlite::memory:")
                                                : "sqlite://" + file.string() + "?mode=ro";
            setenv(environment_name.c_str(), url.c_str(), 1);
            const auto config = domain::ServiceRuntimeConfig::fromEnv(user_context);
            check(bool(config) && config.value().databaseUrl() == std::string_view(url),
                  "environment reader retains the exact URL including empty/query values");
            const auto runtime = domain::serviceRuntimeFromEnv(user_context);
            check(bool(runtime), "environment factory configures the real SQLite runtime");
            ready(user_context);
            if (mode == "uri-hint") {
                check(std::filesystem::is_regular_file(file) && model_table_count(file) == 3,
                      "URI mode=ro hint does not prevent actual schema and bootstrap writes");
            } else {
                check(!std::filesystem::exists(file),
                      "non-file probe does not create the supplied sentinel path");
            }
        } else if (mode == "explicit") {
            const auto ignored = std::filesystem::path(file.string() + ".ignored.sqlite");
            check(!std::filesystem::exists(ignored), "new ignored environment destination");
            const auto url = "sqlite://" + ignored.string();
            setenv(environment_name.c_str(), url.c_str(), 1);
            domain::setup(user_context, file.string());
            ready(user_context);
            check(std::filesystem::is_regular_file(file) && !std::filesystem::exists(ignored),
                  "explicit setup filename takes precedence over the environment factory input");
        } else if (mode == "phases") {
            auto& module = domain::moduleWithBehaviorsAndCheckers(user_context);
            user_context.with_module(module);
            check(!std::filesystem::exists(file),
                  "module installation does not create the named database");
            domain::configureRuntime(user_context, file.string());
            check(model_table_count(file) == 0,
                  "runtime configuration does not create modeled tables");
            ready(user_context);
            check(model_table_count(file) == 3,
                  "explicit readiness creates all three modeled tables");
            ready(user_context);
            check(model_table_count(file) == 3, "repeated readiness keeps the same modeled tables");
        } else if (mode == "nul") {
            const auto result = teaql::prepare_generated_sqlite_runtime_path(
                user_context.memory_resource(), std::string_view("bad\0path", 8));
            check(!result && result.error().kind() ==
                                 teaql::GeneratedRuntimeConfigurationError::Kind::ConnectionError,
                  "NUL path is rejected as a connection-preparation error");
            check(!std::filesystem::exists(file),
                  "invalid path preparation creates no probe database");
        } else if (mode == "blocked-parent") {
            {
                std::ofstream blocker(file);
                check(bool(blocker), "owned non-directory blocker fixture created");
                blocker << "owned fixture\n";
            }
            const auto url = "sqlite://" + file.string() + "/child.sqlite";
            setenv(environment_name.c_str(), url.c_str(), 1);
            const auto result = domain::serviceRuntimeFromEnv(user_context);
            using Error = std::remove_cvref_t<decltype(result.error())>;
            check(!result && result.error().kind() == Error::Kind::ConnectionError,
                  "existing-file parent failure keeps the exact connection category");
        } else {
            throw std::invalid_argument("unknown schema startup mode");
        }
        std::cout << "SCHOOL_CPP_SCHEMA_STARTUP_OK " << mode << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_SCHEMA_STARTUP_FAILED " << error.what() << '\n';
        return 1;
    }
}
