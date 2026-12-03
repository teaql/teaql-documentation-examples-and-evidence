set -euo pipefail
root=$PWD
out="$root/artifacts/cpp-alignment/packaging"
workspace="$root/.alignment/cache/native-runner/school/workspace"
prefix="$root/.alignment/scratch/cpp-school-bundle"
export PATH="$root/.alignment/cache/python-tools/bin:$root/.alignment/cache/python-bin:$PATH"
source "$root/.alignment/workspaces/teaql-cpp/scripts/toolchains/activate.sh"
export CONAN_HOME="$root/.alignment/cache/native-runner/conan-release"
cd "$workspace"
conan install . -r teaql --build=never -pr:h profiles/linux-x86_64-clang23-debug -pr:b profiles/linux-x86_64-clang23-debug -of build/conan --format=json > "$out/conan-graph-2.json" 2> "$out/conan-2.stderr"
cmake -S . -B build -G Ninja -DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake -DCMAKE_BUILD_TYPE=Debug -DTEAQL_RUNTIME_MODE=release -DTEAQL_RUNTIME_SOURCE= > "$out/configure-2.log" 2>&1
cmake --build build --target teaql_console --parallel 2 > "$out/build-2.log" 2>&1
cmake --install build --prefix "$prefix" > "$out/install-2.log" 2>&1
python3 "$root/.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/packaging/bundle-runtime.py" --prefix "$prefix" --compiler-prefix "$root/.alignment/workspaces/teaql-cpp/.tools/toolchains/gcc-16.2.0" --runtime-selection "$workspace/build/runtime_selection.json" --conan-graph "$out/conan-graph-2.json" > "$out/assemble-2.stdout" 2> "$out/assemble-2.stderr"
