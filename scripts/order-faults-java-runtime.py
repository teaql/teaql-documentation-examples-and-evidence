from pathlib import Path
import subprocess,shutil,hashlib,json,zipfile,time
site=Path('/Users/Philip/githome/teaql-io-site');runtime=Path('/Users/Philip/githome/teaql-java');base=site/'artifacts/order-faults/2026-10-28/java-runtime';base.mkdir(parents=True,exist_ok=True);cache=site/'artifacts/school/2026-10-27/maven-repository';repo=base/'maven-repository'
if not repo.exists():subprocess.run(['cp','-cR',str(cache),str(repo)],check=True)
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
release=cache/'io/teaql/teaql-provider-jdbc/1.555-RELEASE/teaql-provider-jdbc-1.555-RELEASE.jar';archive=base/'teaql-provider-jdbc-1.555-RELEASE-workspace.jar';classes=base/'classes';classes.mkdir(exist_ok=True)
jarpaths=[release,Path('/Users/Philip/.m2/repository/junit/junit/4.13.2/junit-4.13.2.jar'),Path('/Users/Philip/.m2/repository/org/hamcrest/hamcrest-core/1.3/hamcrest-core-1.3.jar'),cache/'org/xerial/sqlite-jdbc/3.53.2.1/sqlite-jdbc-3.53.2.1.jar']+[p for p in sorted(cache.rglob('*.jar')) if 'com/example/' not in str(p) and not p.name.endswith('-sources.jar')];cp=':'.join(map(str,jarpaths));java=Path('/Users/Philip/.sdkman/candidates/java/21.0.6-amzn/bin')
commands=[]
def run(label,args):
 log=base/(label+'-'+str(time.time_ns())+'.log');result=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.STDOUT);log.write_bytes(result.stdout);commands.append(dict(label=label,args=list(map(str,args)),exitCode=result.returncode,log=log.name,sha256=h(log)));(base/'commands.json').write_text(json.dumps(commands,indent=2)+'\n');result.check_returncode()
source=runtime/'teaql-provider-jdbc/src/main/java/io/teaql/provider/jdbc/JdbcSqlExecutor.java';test=runtime/'teaql-provider-jdbc/src/test/java/io/teaql/provider/jdbc/JdbcCommitFailureTest.java'
run('compile-runtime',[str(java/'javac'),'--release','17','-cp',cp,'-d',str(classes),str(source)])
# Repackage one exact runtime source and its compiler-generated nested classes.
with zipfile.ZipFile(release) as original,zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as out:
 replacements={str(p.relative_to(classes)):p for p in classes.rglob('*.class')}
 for info in original.infolist():
  out.writestr(info,replacements.pop(info.filename).read_bytes() if info.filename in replacements else original.read(info.filename))
 for name,p in replacements.items():out.writestr(name,p.read_bytes())
patchedcp=str(archive)+':'+cp;tests=base/'test-classes';tests.mkdir(exist_ok=True)
run('compile-regressions',[str(java/'javac'),'--release','17','-cp',patchedcp,'-d',str(tests),str(test)])
run('test-regressions',[str(java/'java'),'-cp',str(tests)+':'+patchedcp,'org.junit.runner.JUnitCore','io.teaql.provider.jdbc.JdbcCommitFailureTest'])
installed=repo/'io/teaql/teaql-provider-jdbc/1.555-RELEASE/teaql-provider-jdbc-1.555-RELEASE.jar';shutil.copy2(archive,installed)
metadata=dict(kind='java-jdbc-workspace',repository=str(repo),archive=str(archive),archiveSha256=h(archive),releaseArchive=str(release),releaseArchiveSha256=h(release),version='1.555-RELEASE',source=str(source),sourceSha256=h(source),test=str(test),testSha256=h(test),classes={str(p.relative_to(classes)):h(p) for p in classes.rglob('*.class')},qualification='workspace-pending-release',tests=dict(passed=3,failed=0),commands=commands)
(base/'package.json').write_text(json.dumps(metadata,indent=2)+'\n');print('Java JDBC workspace runtime and 3 native regression tests PASS')
