# Java Order first-run distribution

Reader instructions are in [source/README.md](source/README.md) and the
[Java Order tutorial](https://teaql.io/docs/languages/java-order-tutorial/).
The source-only download is `order-java-first-run.zip`; `SHA256SUMS` checks it.
`source-sha256.json` binds every packaged input. `source/provenance.json` binds
the unchanged retained generated library, application, model and fixture.

The first-run receipt is additive. It does not replace the old Order seventeen-case
receipt, School baseline, or any lifecycle/stress **RELEASE PENDING** qualification.
The download pins published TeaQL 1.555-RELEASE and uses no runtime checkout.
No model evaluation, generation or Assist request is made by these commands.

## Rebuild and replay this narrow path

Use JDK 21, Maven 3.9+, Bash, unzip and Python 3. From the site root:

```bash
python3 static/examples/order/java-first-run/package.py --check
run_directory="$(mktemp -d)"
unzip -q static/examples/order/java-first-run/order-java-first-run.zip -d "$run_directory"
ORDER_MAVEN_REPOSITORY="$run_directory/maven" \
  bash "$run_directory/order-java/order.sh" build > "$run_directory/build.log" 2>&1
python3 static/examples/order/java-first-run/verify.py \
  "$run_directory/order-java" "$run_directory/maven" \
  "$run_directory/build.log" "$run_directory/evidence"
```

Confirm the cache is absent before the build. Explicit package settings isolate
the run from user/global Maven settings. The runner checks source/archive identity,
initialization, first read, one edit, a new-process readback and two startup guards.
The copied SQLite oracle opens the database read-only. It also records resolved
package hashes and native outputs. It cannot infer an initially empty cache after
the fact; that launch precondition must be recorded honestly by the operator.

If the package changes, run `package.py` without `--check`, repeat the affected
first-run verification, and add a **new** dated receipt. Do not overwrite earlier
receipts or claim all historical advanced handlers were rerun. Keep failure logs
when a failed attempt precedes success. Generated files are not edited for this
distribution; new model/API work requires the model/Assist workflow.
