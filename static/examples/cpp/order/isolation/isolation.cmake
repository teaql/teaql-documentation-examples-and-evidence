add_executable(teaql_order_isolation "${CMAKE_CURRENT_LIST_DIR}/main.cpp")
target_link_libraries(teaql_order_isolation PRIVATE order_workflow_service)
