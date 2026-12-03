add_executable(teaql_school_oracle "${CMAKE_CURRENT_LIST_DIR}/oracle.cpp")
target_link_libraries(teaql_school_oracle PRIVATE school_management_service)
