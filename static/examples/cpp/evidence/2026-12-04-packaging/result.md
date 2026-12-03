# Installed console handoff observation

The first installed console retained a compiler-inserted absolute RUNPATH ahead of $ORIGIN. Minimal-environment ldd still selected the task toolchain, so qualification failed before readback. Full dependency output, dynamic section, manifest, source and exact cleanup are retained.

CMake 4.4.4's INSTALL_REMOVE_ENVIRONMENT_RPATH help explains that install preserves toolchain-added runpaths unless this target property is true. The application install entry now sets it, while keeping INSTALL_RPATH=$ORIGIN/../lib. No binary or generated source is patched.

The second installed bundle passes: ldd resolves libstdc++.so.6/libgcc_s.so.1 from the bundle; dynamic ELF has only the relative runpath; the actual School readback succeeds with only PATH and a local log endpoint in its process environment. Ordinary-before/optimized-after independent SQL snapshots match. System glibc/libm/loader remain host dependencies. This is same-host native Linux qualification, not another ABI/OS result, package publication or website deployment.
