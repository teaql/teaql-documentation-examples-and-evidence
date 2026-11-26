package com.skynet.codegenerator.workspace;

import com.skynet.codegenerator.AbstractGenerator;
import com.skynet.codegenerator.GeneratedFile;
import com.skynet.codegenerator.meta.Domain;
import java.util.List;
import java.util.stream.Collectors;

/** Console targets without a template-based application guide share this contract. */
public class ConsoleAgentInstructionsGenerator extends AbstractGenerator {
    @Override
    public List<String> getScopes() {
        return List.of("typescript-app-console", "python-app-console", "dotnet-app-console", "swift-app-console");
    }

    @Override
    public List<GeneratedFile> generate(Domain domain) {
        String language = currentScope.substring(0, currentScope.indexOf('-'));
        String entities = domain.getObjectDescriptors().stream()
                .map(object -> "- `" + object.getName() + "`")
                .collect(Collectors.joining("\n"));
        String guide = """
                # TeaQL %s console application instructions

                Model: `%s`. Scope: `%s`.

                Read README.md and the application-owned composition root before editing.
                Keep generated domain-library files unchanged. Do not inspect, grep or
                recursively search generated sources to discover APIs. Use current scoped
                Assist and exact compiler diagnostics; if an operation is missing, report
                MISSING_ASSIST with entity, action, field and diagnostic.

                Use the original evaluated KSML file as <model>. Discover an entity/action
                first, then request field-level query help only for fields being used:

                ```text
                cargo teaql %s-assist-query/<entity> --input <model>
                cargo teaql %s-assist-query/<entity>.<field> --input <model>
                cargo teaql %s-assist-create/<entity> --input <model>
                cargo teaql %s-assist-update/<entity> --input <model>
                cargo teaql %s-assist-expression/<entity> --input <model>
                cargo teaql %s-assist-ensure-schema --input <model>
                cargo teaql %s-assist-runtime-custom --input <model>
                ```

                Exact KSML entities:

                %s

                Every bounded query declares non-empty comment and purpose and executes
                through one trusted context named context. Every save has a non-empty audit
                reason. Tenant, actor, policy and provider resources come from that context,
                never writable business JSON. Installing the Runtime Module is passive;
                reconcile schema explicitly through the complete module when the application
                owns startup. Use the real provider and verify persistence after restart.

                Reload complete scalar state before mutation. A reduced projection is not
                an update DTO. Preserve Value, loaded Null and NotLoaded; a null-only default
                must not hide missing projections. Use the native transaction contract for
                multi-entity saves, not a sequence of independent commits.

                Business logic belongs in editable application files. After the first build,
                repair the smallest block identified by compiler or test diagnostics. Record
                exact commands, dependency resolution, failures and database evidence. Keep
                published-runtime results separate from workspace fixes awaiting release.
                """.formatted(language, domain.getName(), currentScope,
                        language, language, language, language, language, language, language, entities);
        return List.of(new GeneratedFile("AGENTS.md", guide));
    }

    @Override public String getTargetFileName(Domain domain) { return "AGENTS.md"; }
    @Override public String getDomainTemplate() { return null; }
}
