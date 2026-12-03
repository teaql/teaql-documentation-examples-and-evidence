# Application-owned install entry. Regeneration of the domain library is unrelated.
set_property(TARGET teaql_console PROPERTY INSTALL_RPATH "$ORIGIN/../lib")
set_property(TARGET teaql_console PROPERTY INSTALL_REMOVE_ENVIRONMENT_RPATH TRUE)
install(TARGETS teaql_console RUNTIME DESTINATION bin)
