#include <school_management_service.hpp>
#include <teaql/runtime/i18n.hpp>
#include <iostream>
#include <stdexcept>
#include <string>
#include <string_view>

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

int main() {
    try {
        teaql::GlobalContext global;
        teaql::Ref<teaql::I18nCatalog> retained;
        {
            auto owner = global.make_user_context();
            auto& user_context = *owner;
            {
                auto parsed = teaql::I18nCatalog::from_json(user_context.memory_resource(), R"({
                  "schema":"teaql.i18n/v1", "defaultLocale":"en", "locales":{
                    "en":{"messages":{"documentation.saved":"Saved successfully"},
                          "vocabulary":{"entity.school":"School"}},
                    "fr":{"messages":{"documentation.saved":"Enregistré"},
                          "vocabulary":{"entity.school":"École"}}
                  }})");
                check(bool(parsed), "application translation catalog parses");
                auto catalog = user_context.make_ref<teaql::I18nCatalog>(std::move(parsed).value());
                user_context.set_i18n_catalog(catalog);
                auto selected = user_context.set_locale_code("fr");
                check(bool(selected), "French locale explicitly selected");
                const auto& installed = user_context.get(catalog);
                check(installed.message(user_context.memory_resource(),
                                        user_context.language(),
                                        "documentation.saved") == "Enregistré",
                      "selected application message overrides default locale");
                check(installed.vocabulary(user_context.memory_resource(),
                                           user_context.language(),
                                           "entity.school") == "École",
                      "selected application vocabulary is translated");
                check(installed.message(user_context.memory_resource(),
                                        teaql::Language::Japanese,
                                        "documentation.saved") == "Saved successfully",
                      "missing selected message falls back to application default");
                check(installed.message(user_context.memory_resource(),
                                        user_context.language(),
                                        "documentation.unknown") == "documentation.unknown",
                      "unknown message returns its stable key");
                auto invalid = user_context.set_locale_code("zz");
                check(!invalid &&
                          invalid.error().kind() == teaql::RuntimeError::Kind::UnsupportedLocale &&
                          user_context.language() == teaql::Language::French,
                      "unsupported locale preserves the previous choice");
                retained = user_context.make_global<teaql::I18nCatalog>(installed);
            }
            // Parsing/Result wrappers have left scope before source close.
            owner->close();
        }
        auto next_owner = global.make_user_context();
        auto& next_user_context = *next_owner;
        auto rebound = next_user_context.rebind_global(retained);
        next_user_context.set_i18n_catalog(rebound);
        check(bool(next_user_context.set_locale_code("fr")), "destination chooses its locale");
        const auto& installed = next_user_context.get(rebound);
        auto message = installed.message(next_user_context.memory_resource(),
                                         next_user_context.language(),
                                         "documentation.saved");
        check(
            message == "Enregistré" &&
                message.get_allocator().resource() == next_user_context.memory_resource(),
            "explicit Global deep copy survives source close and allocates output in destination");
        std::cout << "SCHOOL_CPP_I18N_OK\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_I18N_FAILED " << error.what() << '\n';
        return 1;
    }
}
