add_executable(teaql_runtime_assist_probe "/home/philip/workspace/align-teaql-cpp/artifacts/cpp-alignment/order-isolation/generator/assist-probe.cpp")
target_link_libraries(teaql_runtime_assist_probe PRIVATE order_workflow_service)
