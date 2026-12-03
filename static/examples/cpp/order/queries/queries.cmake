add_executable(teaql_order_queries "${CMAKE_CURRENT_LIST_DIR}/main.cpp")
target_link_libraries(teaql_order_queries PRIVATE order_workflow_service)
