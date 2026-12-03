# Installed Linux console handoff

`install-console.cmake` is an application-owned install entry for the existing
`teaql_console` target. Include it from the editable application CMake; it does
not change generated domain files. It sets `$ORIGIN/../lib` as the install
RUNPATH and explicitly removes compiler-inserted environment runpaths.

After a matching published-package Debug build, install into a new prefix with
`cmake --install BUILD --prefix NEW_PREFIX`. Run `bundle-runtime.py --help` for
its explicit installed prefix, GCC compiler prefix, runtime-selection JSON and
Conan graph inputs. It copies the actual C++/unwind shared runtime bytes and the
provided compiler/TeaQL/SQLite license inputs, then hashes the assembled files.
It rejects an existing lib directory and a source-built graph substitute. Its
ASSEMBLED marker is not execution acceptance.

The retained first attempt failed: CMake preserved an absolute compiler RUNPATH
ahead of `$ORIGIN`, and clean-environment ldd selected the task toolchain.
`INSTALL_REMOVE_ENVIRONMENT_RPATH TRUE` fixes the application install entry
without patching a binary. The second attempt verifies the dynamic section,
actual bundled DSO resolution, and real School readback with only PATH and a
local log endpoint in the process environment. Independent ordinary/-O SQL
snapshots match before and after. The disposable bundle was reclaimed only
after its children completed and all source/input/binary identities were saved.
All databases and diagnostics remain retained.

This is the executed native Linux x86_64 profile on the same host. Host glibc,
libm and dynamic loader remain dependencies. No other distribution/OS/ABI,
fully static executable, prebuilt BMI, remote service or exporter is qualified.
The application bundle is separate from the seven logical TeaQL runtime
packages, the generated domain library and any runtime package publication.
Evidence: `../evidence/2026-12-04-packaging/receipt.json`.
