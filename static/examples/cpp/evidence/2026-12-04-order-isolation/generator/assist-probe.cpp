#include "rendered-runtime.hpp"
#include <iostream>

int main(int argc, char** argv) {
    if (argc != 2) {
        return 2;
    }
    namespace domain = order_workflow_service;
    namespace helper = domain::assist_runtime;
    teaql::GlobalContext global;
    auto owner = global.make_user_context();
    auto& user_context = *owner;
    domain::configureRuntime(user_context, argv[1]);
    helper::bindTrustedIdentity(user_context, "ACTOR-C", "commerce_platform", 2);
    helper::checkTrustedIdentity(user_context, "ACTOR-C", "commerce_platform", 2);
    try {
        helper::bindTrustedIdentity(user_context, "ACTOR-C", "commerce_platform", 2);
        throw std::logic_error("Repeated root binding accepted");
    } catch (const std::logic_error& error) {
        if (std::string_view(error.what()) != "active root may only be assigned once") {
            throw;
        }
    }
    user_context.set_user_identifier("FORGED-ACTOR");
    try {
        helper::checkTrustedIdentity(user_context, "ACTOR-C", "commerce_platform", 2);
        throw std::runtime_error("Forged native actor accepted");
    } catch (const std::logic_error& error) {
        if (std::string_view(error.what()) != "trusted native identity mismatch") {
            throw;
        }
    }
    std::cout << "RUNTIME_ASSIST_NATIVE_BINDING_OK root=2 actorChecked=true onceOnly=true\n";
}
