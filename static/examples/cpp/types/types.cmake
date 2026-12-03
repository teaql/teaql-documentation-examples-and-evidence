add_executable(teaql_scalar_types "${CMAKE_CURRENT_LIST_DIR}/main.cpp")
target_link_libraries(teaql_scalar_types PRIVATE scalar_type_conformance_service)
