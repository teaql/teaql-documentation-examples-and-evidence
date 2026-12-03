# Include this handwritten file from cpp_app_console/CMakeLists.txt after the
# generated domain target exists. It does not change the generated library.
foreach(scenario IN ITEMS advanced configuration paging transactions i18n)
  add_executable(teaql_school_${scenario} "${CMAKE_CURRENT_LIST_DIR}/${scenario}.cpp")
  target_link_libraries(teaql_school_${scenario} PRIVATE school_management_service)
endforeach()
add_executable(teaql_school_privacy "${CMAKE_CURRENT_LIST_DIR}/privacy/privacy.cpp")
target_link_libraries(teaql_school_privacy PRIVATE school_management_service)
