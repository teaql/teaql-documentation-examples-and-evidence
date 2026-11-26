package com.skynet.codegenerator;

import com.skynet.codegenerator.meta.FieldDescriptor;
import com.skynet.codegenerator.meta.ReverseRelation;
import com.skynet.codegenerator.naming.FieldDescriptorNaming;
import com.skynet.codegenerator.naming.GolangReverseRelationNaming;
import com.skynet.codegenerator.naming.ReverseRelationNaming;
import com.skynet.codegenerator.naming.RustReverseRelationNaming;

/** Compact model-aware operations that must not require generated-source discovery. */
final class AdvancedQueryAssist {
    private AdvancedQueryAssist() {}

    static String graph(String scope, ReverseRelation relation) {
        String member = ReverseRelationNaming.memberName(relation);
        String snake = ReverseRelationNaming.snakeName(relation);
        String pascal = ReverseRelationNaming.MemberName(relation);
        String access = switch (scope) {
            case "java-assist-update" -> "root.get" + pascal + "().get(0)";
            case "rust-assist-update" -> "root." + RustReverseRelationNaming.rustMemberName(relation) + "().value().unwrap().data[0].clone()";
            case "python-assist-update" -> "root." + snake + "()[0]";
            case "golang-assist-update" -> "root." + pascal + "().Items()[0]";
            case "dotnet-assist-update" -> "root." + pascal + "[0]";
            case "swift-assist-update" -> "root." + member + "[0]";
            case "typescript-assist-update" -> "root." + member + "()[0]";
            default -> throw new IllegalArgumentException(scope);
        };
        String append = switch (scope) {
            case "java-assist-update" -> "root." + ReverseRelationNaming.appender(relation) + "(child)";
            case "python-assist-update" -> "root." + snake + "().append(child)";
            case "golang-assist-update" -> "root." + pascal + "().Add(child)";
            case "dotnet-assist-update" -> "root." + pascal + ".Add(child)";
            case "swift-assist-update" -> "root." + member + ".append(child)";
            case "typescript-assist-update" -> "root." + member + "().push(child)";
            default -> null;
        };
        return "\n\n## Multi-entity graph update: " + snake + "\n\n"
            + "Load the full root and full child entities with the bounded relation selector from query field Assist. "
            + "Do not reduce projections for entities that will be saved. Access a loaded child using `" + access + "`. "
            + (append == null ? "" : "For a new child constructed through its Create Assist, bind its required references and append it with `" + append + "`; it is saved in the same root graph. ")
            + "Modify business fields through generated updaters and attach a non-empty audit reason. For graph-cascade runtimes save the root once through context; Rust uses the explicit transaction capability below. "
            + (scope.equals("rust-assist-update")
                ? "Rust loaded relation views are read-only; saving the parent alone does not save an independently changed child clone. Load both full entities separately, then use `context.execute_in_transaction::<ServiceRuntimeExecutor, _, _>(|transaction| Box::pin(async move { transaction.save_audited(root.audit_as(reason)).await?; transaction.save_audited(child.audit_as(reason)).await?; Ok(()) })).await`. ServiceRuntimeExecutor is exported by the generated SQL runtime. The transaction capability, not the outer context, executes both audited saves. "
                : "Swift children are value types: update the array element in place. ")
            + "Never substitute several independent root saves for one atomic graph save.\n\n"
            + "Verify a successful root-and-child commit, then independently advance the child version before saving an older loaded graph. "
            + "Require an optimistic conflict and check that every earlier graph write rolled back. "
            + "Keep the competing committed revision; do not implement rollback by compensating writes. "
            + "Re-read with a fresh process and a read-only database oracle.\n";
    }

    static String pagination(String scope) {
        String[] methods = switch (scope) {
            case "java-assist-list-page" -> new String[]{"optimizeForContinuousPageFetch(namespace, ttlSeconds)", "optimizePaginationWithIdSet(namespace, ttlSeconds, maxIds)"};
            case "rust-assist-list-page", "python-assist-list-page" -> new String[]{"optimize_for_continuous_page_fetch_with(namespace, ttl_seconds)", "optimize_pagination_with_id_set_config(namespace, ttl_seconds, max_ids)"};
            case "golang-assist-list-page" -> new String[]{"OptimizeForContinuousPageFetchWith(namespace, ttlSeconds)", "OptimizePaginationWithIDSetConfig(namespace, ttlSeconds, maxIDs)"};
            case "dotnet-assist-list-page" -> new String[]{"OptimizeForContinuousPageFetchWith(namespace, ttlSeconds)", "OptimizePaginationWithIdSet(namespace, ttlSeconds, maxIds)"};
            case "swift-assist-list-page" -> new String[]{"optimizeForContinuousPageFetch(namespace: namespace, ttlSeconds: ttlSeconds)", "optimizePaginationWithIdSet(namespace: namespace, ttlSeconds: ttlSeconds, maxIds: maxIds)"};
            case "typescript-assist-list-page" -> new String[]{"optimizeForContinuousPageFetchWith(namespace, ttlSeconds)", "optimizePaginationWithIdSetConfig(namespace, ttlSeconds, maxIds)"};
            default -> throw new IllegalArgumentException(scope);
        };
        return "\n\n## Optional pagination plans\n\n"
                + "Choose these options in the trusted application composition; never copy retention controls from untrusted JSON or TFP. "
                + "Apply the optimization before purpose, retain non-empty comment and purpose, and execute through the same UserContext.\n\n"
                + "| Plan | Generated Request API |\n| --- | --- |\n"
                + "| Continuous cursor | `" + methods[0] + "` |\n"
                + "| Retained ordered ID set | `" + methods[1] + "` |\n\n"
                + "Continuous pages require a single ID sort and a bounded page size. Keep one context while requesting adjacent offsets; "
                + "page zero reports OFFSET_FALLBACK:FIRST_PAGE and the next boundary can report CURSOR_SEEK. A missing cursor falls back visibly. "
                + "Do not equate correct OFFSET results with a verified cursor plan.\n\n"
                + "ID-set pagination supports arbitrary offsets and deterministic composite sorting. A complete set reports ID_SET_BUILD then ID_SET_HIT "
                + "and its length is the exact total, including zero. maxIds overflow reports ID_SET_FALLBACK_LIMIT_EXCEEDED; the observed count is a lower bound, "
                + "not a truncated exact total. An explicitly requested ordinary count can still produce an exact page total. "
                + "Changing predicates must select a separate retained set. Continuous cursors and ID sets are different optimizations. "
                + "Check runtime plan observations as well as rows against the recorded dependency; API presence alone does not certify a published runtime.\n";
    }

    static String rows(String scope) {
        String count = switch (scope) {
            case "rust-assist-query", "python-assist-query" -> "count_as(alias)";
            case "golang-assist-query", "dotnet-assist-query" -> "CountAs(alias)";
            default -> "countAs(alias)";
        };
        String terminal = switch (scope) {
            case "java-assist-query" -> "aggregation(context); read grouped records with result.toList()";
            case "rust-assist-query" -> "execute_for_rows(&context).await?";
            case "golang-assist-query" -> "ExecuteRecords(context)";
            case "python-assist-query" -> "await execute_for_rows(context)";
            case "dotnet-assist-query" -> "await ExecuteForRowsAsync(context)";
            case "swift-assist-query" -> "try await executeForRows(context)";
            case "typescript-assist-query" -> "await executeForRows(context)";
            default -> throw new IllegalArgumentException(scope);
        };
        return "\n\n## Aggregate result contract\n\n"
                + "Use `" + count + "` for a named row count. Field-level Assist supplies group and "
                + "numeric aggregate methods. Keep aggregates before the intent stage. After non-empty "
                + "comment and purpose, the analytic terminal is `" + terminal + "`.\n"
                + "Aggregate aliases are read-only result values, never writable entity properties.\n";
    }

    static String reverse(String scope, ReverseRelation relation) {
        String member = ReverseRelationNaming.MemberName(relation);
        String snake = ReverseRelationNaming.snakeName(relation);
        String plurals = ReverseRelationNaming.MemberNames(relation);
        String snakePlurals = ReverseRelationNaming.snakeNames(relation);
        String selection = switch (scope) {
            case "rust-assist-query" -> "select_" + RustReverseRelationNaming.rustMemberName(relation) + "_with(childRequest)";
            case "python-assist-query" -> "select_" + snake + "_with(childRequest)";
            case "golang-assist-query", "dotnet-assist-query" -> "Select" + member + "With(childRequest)";
            default -> "select" + member + "With(childRequest)";
        };
        String count = switch (scope) {
            case "rust-assist-query" -> RustReverseRelationNaming.rustCountAggregateMethod(relation).getAliasName();
            case "golang-assist-query" -> GolangReverseRelationNaming.golangCountAggregateMethod(relation).getAliasName();
            case "python-assist-query" -> "count_" + snakePlurals + "_as";
            case "dotnet-assist-query" -> "Count" + plurals + "As";
            default -> "count" + plurals + "As";
        };
        StringBuilder text = new StringBuilder("\n\n## Bounded child selection and relation analytics\n\n")
                .append("| Capability | Generated API |\n| --- | --- |\n")
                .append("| Child request | `").append(selection).append("` |\n")
                .append("| Relation count | `").append(count).append("(alias)` |\n");
        if (scope.equals("rust-assist-query")) {
            RustReverseRelationNaming.rustFieldAggregateMethods(relation).stream()
                    .filter(m -> m.getName().startsWith("sum_") || m.getName().startsWith("avg_"))
                    .forEach(m -> metric(text, m.getAliasName()));
        } else if (scope.equals("golang-assist-query")) {
            GolangReverseRelationNaming.golangFieldAggregateMethods(relation).stream()
                    .filter(m -> m.getName().startsWith("Sum") || m.getName().startsWith("Avg"))
                    .forEach(m -> metric(text, m.getAliasName()));
        } else {
            for (FieldDescriptor field : relation.getChild().getPredefinedFields()) {
                if (!field.getBooleanAttribute("isNumber")) continue;
                for (String operation : new String[] {"sum", "avg"}) {
                    String method = switch (scope) {
                        case "python-assist-query" -> operation + "_" + FieldDescriptorNaming.columnName(field)
                                + "_of_" + snakePlurals + "_as";
                        case "dotnet-assist-query" -> Character.toUpperCase(operation.charAt(0)) + operation.substring(1)
                                + FieldDescriptorNaming.MemberName(field) + "Of" + plurals + "As";
                        default -> operation + FieldDescriptorNaming.MemberName(field) + "Of" + plurals + "As";
                    };
                    metric(text, method);
                }
            }
        }
        if (scope.equals("rust-assist-query")) {
            text.append("\nFor typed parent results, use execute_for_list and underscore-prefixed aliases "
                    + "such as `_count`; read them through the public Entity::dynamic_property accessor. "
                    + "Do not assume execute_for_rows applies typed relation enhancement.\n");
        } else if (scope.equals("java-assist-query")) {
            text.append("\nRead relation metrics on executeForList results with row.getDynamicProperty(alias). "
                    + "For grouped analytic queries, use aggregation(context).toList().\n");
        } else if (scope.equals("dotnet-assist-query")) {
            text.append("\nAnalytic Record values are TeaQL Value wrappers. Use TryF64() or TryText() "
                    + "and reject missing values instead of casting wrappers through Convert.\n");
        }
        return text.append("\nUse a child Request from the child entity's Query Assist. Bound the parent "
                + "and child independently and include an ID sort tie-breaker. Verify Top-N with at least "
                + "two parents. SQLite may select bounded runtime probes; do not promise a window-only plan.\n"
                + "Relation metrics execute in the provider and do not materialize the child list. "
                + "Do not replace them with application-side counting or summing.\n").toString();
    }

    private static void metric(StringBuilder text, String method) {
        text.append("| Relation metric | `").append(method).append("(alias, childRequest)` |\n");
    }
}
