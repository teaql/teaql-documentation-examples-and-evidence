// Source-only bridge regression. Deliberately bypasses the business DTO and
// generated graph facade; this low-level probe is not application feature code.
Json guard_negative(teaql::GlobalContext& global, const char* database, std::string_view test) {
#if !defined(TEAQL_RUNTIME_HAS_MUTATION_GUARD)
    throw std::runtime_error("SOURCE_GUARD_REQUIRED");
#else
    auto owner = global.make_user_context();
    auto& user_context = *owner;
    auto executor = domain::configureRuntime(user_context, database);
    const auto* principal = session(test == "readonly" ? "readonly" : "a");
    check(principal && assemble(user_context, *principal).has_value(), "Guard probe trusted scope");
    auto memory = user_context.memory_resource();
    auto& metadata = user_context.make<teaql::detail::UserContextMetadata>(user_context);
    auto& implementation = user_context.get(executor);
    teaql::ResourceBorrow<domain::DataServiceExecutor> borrow(
        std::allocator_arg,
        teaql::Allocator(memory),
        implementation,
        teaql::detail::resource_arena(memory));
    auto& service =
        user_context.make<teaql::detail::RuntimeDataService<teaql::detail::UserContextMetadata,
                                                            domain::DataServiceExecutor>>(metadata,
                                                                                          borrow);
    const auto intent = teaql::MutationIntent::create(memory, "Probe native trusted guard denial");
    check(bool(intent), "Guard probe audit intent");
    service.with_mutation_intent(intent.value());
    const bool item = test == "foreign-item";
    const std::uint64_t id = test == "other-buyer" ? 3 : test == "other-tenant" ? 5 : item ? 5 : 1;
    teaql::UpdateCommand command(
        std::allocator_arg, teaql::Allocator(memory), item ? "OrderItem" : "CustomerOrder", id);
    command.expected_version_value = 1;
    command.value(item ? "product_name" : "order_note", "Denied native probe");
    if (test == "forbidden-field") {
        command.value("buyer_reference", "BUYER-FORGED");
    } else if (test == "identity-header") {
        command.value("id", std::uint64_t{999});
    } else if (test == "version-header") {
        command.value("version", std::int64_t{99});
    } else if (test == "unversioned") {
        command.expected_version_value.reset();
    } else if (test == "missing-business") {
        command.values.fields.clear();
        command.value("update_time", std::int64_t{1});
    } else if (test != "readonly" && test != "other-buyer" && test != "other-tenant" && !item) {
        throw std::runtime_error("Unknown guard negative control");
    }
    const auto& result = service.update(command).wait();
    check(!result, "Native guard rejected bypass probe");
    using Error = teaql::DataServiceError<typename domain::DataServiceExecutor::Error>;
    check(result.error().kind() == Error::Kind::Runtime, "Native guard preserves Runtime error");
    const auto kind = result.error().runtime_error().kind();
    const bool atomic = test == "other-buyer" || test == "other-tenant" || item;
    check(kind == (atomic ? teaql::RuntimeError::Kind::OptimisticLockConflict
                          : teaql::RuntimeError::Kind::Policy),
          "Exact native guard error kind");
    return object({{"code", quote(atomic ? "ATOMIC_SCOPE_REJECTED" : "POLICY_REJECTED")},
                   {"control", quote(test)}});
#endif
}
