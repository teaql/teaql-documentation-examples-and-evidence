add_executable(teaql_inspection_note "${CMAKE_CURRENT_LIST_DIR}/main.cpp")
target_link_libraries(teaql_inspection_note PRIVATE school_management_service)
