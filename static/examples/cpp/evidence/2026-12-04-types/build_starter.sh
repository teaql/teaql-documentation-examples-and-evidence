set -euo pipefail
root=$PWD
out="$root/artifacts/cpp-alignment/types"
workspace="$root/.alignment/cache/type-probe/complete/workspace"
export CONAN_HOME="$root/.alignment/cache/native-runner/conan-release"
export PATH="$root/.alignment/cache/python-tools/bin:$root/.alignment/cache/python-bin:$PATH"
source "$root/.alignment/workspaces/teaql-cpp/scripts/toolchains/activate.sh"
python3 "$workspace/tools/context_markers.py" --check > "$out/markers.log" 2>&1
cd "$workspace"
conan install . -r teaql --build=never -pr:h profiles/linux-x86_64-clang23-debug -pr:b profiles/linux-x86_64-clang23-debug -of build/conan --format=json > "$out/conan-graph.json" 2> "$out/conan-install.stderr"
cmake -S . -B build -G Ninja -DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake -DCMAKE_BUILD_TYPE=Debug -DTEAQL_RUNTIME_MODE=release -DTEAQL_RUNTIME_SOURCE= > "$out/configure.log" 2>&1
cmake --build build --parallel 2 > "$out/build-starter.log" 2>&1
ctest --test-dir build --no-tests=error --output-on-failure > "$out/starter-ctest.log" 2>&1
