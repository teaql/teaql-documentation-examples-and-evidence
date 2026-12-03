mkdir "$consumer/native-examples"
mkdir -p "$consumer/native-examples/cpp/school/privacy"
for file in advanced.cmake advanced.cpp configuration.cpp paging.cpp pagination_guide.hpp transactions.cpp i18n.cpp privacy/privacy.cpp privacy/model.xml; do
  curl -fsSL "$examples_url/school/$file" -o "$consumer/native-examples/cpp/school/$file"
done
for file in check_privacy.py check_transactions.py; do
  curl -fsSL "$examples_url/$file" -o "$consumer/native-examples/cpp/$file"
done
curl -fsSL "$examples_url/evidence/2026-12-04-native/receipt.json" -o "$consumer/native-examples/receipt.json"
python3 - "$consumer/native-examples" <<'PYCODE'
import hashlib, json, pathlib, sys
root = pathlib.Path(sys.argv[1])
qualified = json.loads((root / 'receipt.json').read_text())['sourceHashes']
for file in (root / 'cpp').rglob('*'):
    if file.is_file():
        name = str(file.relative_to(root / 'cpp'))
        if hashlib.sha256(file.read_bytes()).hexdigest() != qualified[name]:
            raise ValueError('Qualified source differs: ' + name)
PYCODE
printf '\ninclude("%s/native-examples/cpp/school/advanced.cmake")\n' "$consumer" \
  >> "$consumer/workspace/cpp_app_console/CMakeLists.txt"
cmake -S "$consumer/workspace" -B "$consumer/workspace/build" -G Ninja \
  -DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake \
  -DCMAKE_BUILD_TYPE=Debug -DTEAQL_RUNTIME_MODE=release -DTEAQL_RUNTIME_SOURCE=
