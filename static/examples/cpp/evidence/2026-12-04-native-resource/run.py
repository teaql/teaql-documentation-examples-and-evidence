from pathlib import Path
import hashlib,json,os,subprocess,signal
root=Path.cwd();out=root/'artifacts/cpp-alignment/native-resource';workspace=root/'.alignment/cache/native-runner/school/workspace';binary=workspace/'build/cpp_app_console/teaql_school_native_resource'
with (out/'final.stdout').open('xb') as stdout,(out/'final.stderr').open('xb') as stderr:
 child=subprocess.Popen([str(binary)],stdout=stdout,stderr=stderr,env={**os.environ,'TEAQL_LOG_ENDPOINT':str(out/'runtime.log')},start_new_session=True)
 try:code=child.wait(timeout=60)
 except subprocess.TimeoutExpired:
  os.killpg(child.pid,signal.SIGTERM)
  try:child.wait(timeout=5)
  except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
  code=124
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
receipt={'status':'PASS' if code==0 else 'FAIL','runtimeCommit':'d0730d124d4f3a0970e137df7eea25c63730c033','exitCode':code,'binarySha256':sha(binary),'runtimeSelection':json.loads((workspace/'build/runtime_selection.json').read_text()),'sourceHashes':{f'school/{n}':sha(root/'.alignment/workspaces/teaql-documentation-examples-and-evidence/static/examples/cpp/school'/n) for n in ['native_resource.cpp','native_resource.cmake']},'scope':'Real POSIX pipe read descriptor; pending cancellation observes live handle before exactly one successful close syscall; fcntl EBADF, writer remains separately live; owner destruction does not repeat','cleanup':'Child reaped; both pipe descriptors closed by their owners; no named file created'}
(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print('native-resource',code);raise SystemExit(code)
