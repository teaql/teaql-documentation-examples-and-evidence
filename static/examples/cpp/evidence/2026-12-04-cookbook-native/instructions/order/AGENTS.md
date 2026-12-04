# C++ application workspace

## TeaQL workspace rules

- Work in application-owned files. Keep the generated domain library read-only.
- Discover API names and signatures through model-aware Assist only.
  Do not read or search generated library source for API discovery. Use the
  original evaluated KSML file or directory and its exact entity and field names.
- Ask for the current entity and action first. Request field-level query help
  only for the fields you use. If Assist lacks the operation, report
  `MISSING_ASSIST` with the entity, action, and relevant field or diagnostic.

Read `cpp_lib_core/ASSIST.md` and the current entity, action, and field files
under `cpp_lib_core/assist/`. Validate API usage by compiling and testing the
application.
- Use the trusted `UserContext` as the only runtime argument for generated query
  execution and saves. Resolve tenant, actor, authorization, and provider
  resources from trusted application setup.
- Keep queries bounded and provide a non-empty purpose and comment. Supply a
  non-empty audit reason for writes through the API shown by Assist.

Edit business code under cpp_app_console/; lib/ inside cpp_lib_core/ is regenerable implementation.
Generate this starter once. Regenerate only cpp-lib-core into cpp_lib_core/ to retain application edits.
Restore/check generated boundaries with python3 tools/context_markers.py --restore / --check.
Use the explicit CMake runtime selector documented in README.md.

## Model entities

| entity-name | display-name |
|-------------|--------------|
| commerce_platform | Commerce Platform |
| order_status | Order Status |
| customer_order | Customer Order |
| order_item | Order Item |


## Application entry and context

Start in `cpp_app_console/src/main.cpp`. The console creates its UserContext
with `global.make_user_context()`. Bind Q through `user_context.queries<query_factory>()`.
Q/E/model APIs use lowerCamelCase. Select complete scalar state before modifying
persisted objects. Context results expire at close. An explicit copy retains
them in their destination scope.
## Install the C++ dependencies

The published Conan 2.35 package uses Linux x86_64, Clang 23, C++20,
libstdc++11 and Debug. Activate the
[TeaQL C++ 0.2.0 native toolchain](https://github.com/teaql/teaql-cpp/blob/0.2.0/docs/development_toolchain.md)
before configuring the project. The runtime package brings SQLite transitively.

From this directory, configure the Conan remote once and install the published binaries.

```sh
conan remote add teaql https://nexus.teaql.io/repository/conan-hosted/conan
conan install . -r teaql --build=never -pr:h profiles/linux-x86_64-clang23-debug -pr:b profiles/linux-x86_64-clang23-debug -of build/conan
cmake -S . -B build -DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake -DCMAKE_BUILD_TYPE=Debug -DTEAQL_RUNTIME_MODE=release
cmake --build build
```

When the Registry requires authentication, run `conan remote login teaql USERNAME`
and enter the Registry access token at the password prompt.
