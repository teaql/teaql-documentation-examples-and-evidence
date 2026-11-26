package com.skynet.codegenerator;

import java.io.File;
import java.io.IOException;
import java.util.Arrays;
import java.util.Collections;
import java.util.Set;
import java.util.TreeSet;

import javax.servlet.http.HttpServletResponse;

import org.stringtemplate.v4.ST;
import org.stringtemplate.v4.STGroup;
import org.stringtemplate.v4.STGroupString;

import com.skynet.codegenerator.meta.BaseDomainManager;
import com.skynet.codegenerator.meta.Domain;
import com.skynet.codegenerator.meta.FieldDescriptor;
import com.skynet.codegenerator.meta.ObjectDescriptor;
import com.skynet.codegenerator.meta.ObjectType;
import com.skynet.codegenerator.meta.ReverseRelation;
import com.skynet.codegenerator.naming.GolangObjectDescriptorNaming;
import com.skynet.codegenerator.naming.ObjectDescriptorNaming;
import com.skynet.codegenerator.naming.ReverseRelationNaming;
import com.skynet.codegenerator.naming.RustObjectDescriptorNaming;
import com.skynet.codegenerator.naming.RustReverseRelationNaming;

import cn.hutool.core.io.FileUtil;
import cn.hutool.core.io.resource.ResourceUtil;

public class TemplatePreviewService {
    private static final Set<String> ALLOWED_TARGETS =
            Collections.unmodifiableSet(
                    new TreeSet<>(
                            Arrays.asList(
                                    "agent",
                                    "doc",
                                    "evaluation",
                                    "golang-lib-core",
                                    "golang-app-console",
                                    "golang-web-gin",
                                    "python-lib-core",
                                    "python-app-console",
                                    "python-web-fastapi",
                                    "dotnet-lib-core",
                                    "dotnet-app-console",
                                    "dotnet-web-aspnet",
                                    "typescript-lib-core",
                                    "typescript-app-console",
                                    "typescript-web-hono",
                                    "typescript-app-expo",
                                    "swift-lib-core",
                                    "swift-app-console",
                                    "java-lib-core",
                                    "java-app-console",
                                    "java-web-micronaut",
                                    "java-web-quarkus",
                                    "java-web-spring-boot",
                                    "mergemodel",
                                    "rust-lib-core",
                                    "rust-app-console",
                                    "rust-web-axum",
                                    "rust-web-topcoat")));

    public Set<String> allowedTargets() {
        return ALLOWED_TARGETS;
    }

    public void validateTargetSafe(String target) {
        if (target == null || target.trim().isEmpty()) {
            throw new SecurityException("Target cannot be empty");
        }

        String rootTarget = rootTarget(target);
        if (!ALLOWED_TARGETS.contains(rootTarget) && !rootTarget.contains("-assist-")) {
            throw new SecurityException(
                    "Target '" + rootTarget + "' is not in the whitelist and is not an assist target.");
        }

        if (!targetExists(rootTarget)) {
            throw new SecurityException("Target resources do not exist on server: " + rootTarget);
        }
    }

    public void processIndexRequest(GenerateContext generateContext, HttpServletResponse response) throws Exception {
        response.setContentType("text/html;charset=utf-8");
        Domain domain = parseDomain(generateContext);
        
        String templateContent = readClasspathUtf8("generator/index.html.stg");
        if (templateContent == null || templateContent.isEmpty()) {
            response.setStatus(404);
            response.getWriter().write("## ❌ Error\n\nTemplate index.html.stg not found.");
            return;
        }

        STGroupString groupString = new STGroupString("index", templateContent, '$', '$');
        groupString.registerModelAdaptor(
                com.skynet.codegenerator.meta.SKYNETObject.class,
                new com.skynet.codegenerator.meta.SKYNETObjectAdaptor());
        ST st = groupString.getInstanceOf("index");
        if (st == null) {
            response.setStatus(500);
            return;
        }

        addIfAccepted(st, "domain", domain);
        addIfAccepted(st, "targets", ALLOWED_TARGETS);

        response.getWriter().write(st.render());
        response.getWriter().flush();
    }

    public void processAssistRequest(String path, GenerateContext generateContext, HttpServletResponse response)
            throws Exception {
        String[] parts = path.split("/");
        String scope = parts[0];
        String objectLocation = parts.length > 1 ? parts[1] : null;
        String objectName = objectLocation;
        String fieldName = null;
        if (objectLocation != null && scope.endsWith("-assist-query")) {
            int fieldSeparator = objectLocation.indexOf('.');
            if (fieldSeparator >= 0) {
                objectName = objectLocation.substring(0, fieldSeparator);
                fieldName = objectLocation.substring(fieldSeparator + 1);
            }
        }

        response.setContentType("text/markdown;charset=utf-8");
        Domain domain = parseDomain(generateContext);

        String templateName = fieldName == null ? "prompt.md.stg" : "field.md.stg";
        String templatePath = "generator/" + scope + "/" + templateName;
        String templateContent = readClasspathUtf8(templatePath);
        if (templateContent == null || templateContent.isEmpty()) {
            throw new RuntimeException("Template not found or empty: " + templatePath);
        }

        ST st = createTemplate(templateContent, response);
        if (st == null) {
            return;
        }

        addIfAccepted(st, "domain", domain);
        addIfAccepted(st, "path", path);

        if (objectName != null && !objectName.isEmpty()) {
            ObjectDescriptor entity = domain.findObjectDescriptor(objectName);
            if (entity != null) {
                addIfAccepted(st, "entity", entity);
            } else if (!scope.endsWith("-assist-tool-api")) {
                response.setStatus(400);
                response.getWriter().write("## ❌ Error\n\nObject `" + objectName + "` not found in model.\n");
                response.getWriter().flush();
                return;
            }
            FieldDescriptor field = null;
            if (fieldName != null) {
                if (fieldName.isBlank() || fieldName.contains(".")) {
                    writeFieldAssistError(response, scope, objectLocation, entity,
                            "Only one KSML field is supported in the current field Assist version.");
                    return;
                }
                String requestedFieldName = fieldName;
                field = entity.getPredefinedFields().stream()
                        .filter(candidate -> candidate.getName().equals(requestedFieldName))
                        .findFirst()
                        .orElse(null);
                if (field == null && scope.endsWith("-assist-query")) {
                    ReverseRelation reverseRelation = entity.getReverseRelations().stream()
                            .filter(candidate -> ReverseRelationNaming.snakeName(candidate)
                                    .equals(requestedFieldName))
                            .findFirst()
                            .orElse(null);
                    if (reverseRelation != null) {
                        response.getWriter().write(AssistCapabilityContract.appendTo(
                                scope,
                                renderReverseRelationAssist(scope, entity, reverseRelation, objectLocation)));
                        response.getWriter().flush();
                        return;
                    }
                }
                if (field == null) {
                    writeFieldAssistError(response, scope, objectLocation, entity,
                            "Field `" + fieldName + "` was not found using exact KSML spelling.");
                    return;
                }
                addIfAccepted(st, "field", field);
                addIfAccepted(st, "objectLocation", objectLocation);
            }
            addIfAccepted(st, "moduleName", objectName);

            if (scope.endsWith("-assist-tool-api")
                    && !addToolApiModuleContent(st, scope, objectName, response)) {
                return;
            }
        }

        String rendered = st.render();
        if (fieldName == null && scope.endsWith("-assist-query") && objectName != null) {
            ObjectDescriptor entity = domain.findObjectDescriptor(objectName);
            rendered += renderQueryFieldIndex(scope, entity) + AdvancedQueryAssist.rows(scope);
        }
        if (scope.endsWith("-assist-update") && objectName != null && fieldName == null) {
            for (var relation : domain.findObjectDescriptor(objectName).getReverseRelations())
                rendered += AdvancedQueryAssist.graph(scope, relation);
        }
        if (scope.endsWith("-assist-list-page")) rendered += AdvancedQueryAssist.pagination(scope);
        response.getWriter().write(AssistCapabilityContract.appendTo(scope, rendered));
        response.getWriter().flush();
    }

    private void writeFieldAssistError(
            HttpServletResponse response,
            String scope,
            String objectLocation,
            ObjectDescriptor entity,
            String reason) throws IOException {
        response.setStatus(400);
        response.getWriter().write("## Unsupported Query Assist location\n\n"
                + "Requested KSML object location: `" + objectLocation + "`\n\n"
                + reason + "\n\n"
                + renderAvailableFields(scope, entity));
        response.getWriter().flush();
    }

    private String renderQueryFieldIndex(String scope, ObjectDescriptor entity) {
        return "\n\n## Field-specific Query Assist\n\n"
                + "Use the canonical KSML field name from this list. Do not substitute a language "
                + "member name, JSON name, or database column.\n\n"
                + renderAvailableFields(scope, entity);
    }

    private String renderAvailableFields(ObjectDescriptor entity) {
        return renderAvailableFields(null, entity);
    }

    private String renderAvailableFields(String scope, ObjectDescriptor entity) {
        StringBuilder result = new StringBuilder("| KSML field | Type | Field help |\n"
                + "| --- | --- | --- |\n");
        for (FieldDescriptor field : entity.getPredefinedFields()) {
            String location = entity.getName() + "." + field.getName();
            String help = scope == null ? "`" + location + "`" : "`" + scope + "/" + location + "`";
            result.append("| `").append(field.getName()).append("` | `")
                    .append(fieldAssistType(field)).append("` | ").append(help).append(" |\n");
        }
        if (scope != null && scope.endsWith("-assist-query") && !entity.getReverseRelations().isEmpty()) {
            result.append("\nGenerated reverse relations are derived from referencing KSML fields. "
                    + "Use their exact generated location for relation selection and access:\n\n"
                    + "| Generated reverse relation | Child entity | Field help |\n"
                    + "| --- | --- | --- |\n");
            for (ReverseRelation relation : entity.getReverseRelations()) {
                String relationName = ReverseRelationNaming.snakeName(relation);
                String location = entity.getName() + "." + relationName;
                result.append("| `").append(relationName).append("` | `")
                        .append(relation.getChild().getName()).append("` | `")
                        .append(scope).append("/").append(location).append("` |\n");
            }
        }
        return result.toString();
    }

    private String renderRustReverseRelationAssist(
            ObjectDescriptor entity, ReverseRelation relation, String objectLocation) {
        String relationName = RustReverseRelationNaming.rustMemberName(relation);
        String relationNames = RustReverseRelationNaming.rustMemberNames(relation);
        String childPlural = RustObjectDescriptorNaming.rustPluralName(relation.getChild());
        boolean oneToOne = ReverseRelationNaming.oneToOne(relation);
        String valueType = oneToOne
                ? RustObjectDescriptorNaming.rustStructName(relation.getChild())
                : "SmartList<" + RustObjectDescriptorNaming.rustStructName(relation.getChild()) + ">";
        return "<!-- ephemeral -->\n\n"
                + "# Rust Query Reverse-Relation Assist — `" + objectLocation + "`\n\n"
                + "KSML entity: `" + entity.getName() + "`  \n"
                + "Generated reverse relation: `" + relationName + "`  \n"
                + "Child entity: `" + relation.getChild().getName() + "`\n\n"
                + "| Capability | Generated API |\n"
                + "| --- | --- |\n"
                + "| Select | `.select_" + relationName + "()`, `.select_" + relationName
                + "_with(Q::" + childPlural + "_minimal())` |\n"
                + "| Filter nested request | `with_" + relationName
                + "_matching(request)`, `without_" + relationName + "_matching(request)` |\n"
                + "| Presence | `have_" + relationNames + "()`, `have_no_" + relationNames + "()` |\n"
                + "| Entity access | `entity." + relationName + "()` returns `RelationHandle<'_, "
                + valueType + ">` |\n\n"
                + "`RelationHandle` never performs an implicit database query. Inspect `state()` when "
                + "the distinction matters, and call `value()` only after the relation was explicitly "
                + "selected. `value()` is present for Loaded and loaded-empty lists; it is absent for "
                + "NotLoaded (and for an empty to-one relation).\n\n"
                + "```rust\n"
                + "let handle = entity." + relationName + "();\n"
                + "let value = handle.value().ok_or(\"" + relationName + " was not loaded\")?;\n"
                + "```\n\n"
                + "Apply query methods before `.purpose(...)`; execution still requires non-empty "
                + "`.comment(...)`, `.purpose(...)`, and exactly one context argument.\n";
    }

    private String renderReverseRelationAssist(
            String scope, ObjectDescriptor entity, ReverseRelation relation, String objectLocation) {
        if ("rust-assist-query".equals(scope)) {
            return renderRustReverseRelationAssist(entity, relation, objectLocation)
                    + AdvancedQueryAssist.reverse(scope, relation);
        }
        String member = ReverseRelationNaming.MemberName(relation);
        String snake = ReverseRelationNaming.snakeName(relation);
        String childPlural = ObjectDescriptorNaming.camelNameInPluralForm(relation.getChild());
        String selection = switch (scope) {
            case "java-assist-query" -> ".select" + member + "()` or `.select" + member
                    + "With(Q." + childPlural + "WithMinimalFields())";
            case "golang-assist-query" -> "Select" + member + "With("
                    + GolangObjectDescriptorNaming.golangModuleName(relation.getChild()) + ".New"
                    + GolangObjectDescriptorNaming.golangStructName(relation.getChild()) + "MinimalRequest())";
            case "swift-assist-query" -> ".select" + member + "()";
            case "python-assist-query" -> ".select_" + snake + "()";
            case "dotnet-assist-query" -> ".Select" + member + "()";
            case "typescript-assist-query" -> ".select" + member + "With(Q."
                    + childPlural + "WithMinimalFields())";
            default -> throw new IllegalArgumentException("Unsupported Query Assist scope: " + scope);
        };
        return "<!-- ephemeral -->\n\n"
                + "# Query Reverse-Relation Assist — `" + objectLocation + "`\n\n"
                + "KSML entity: `" + entity.getName() + "`  \n"
                + "Derived reverse relation: `" + snake + "`  \n"
                + "Child entity: `" + relation.getChild().getName() + "`\n\n"
                + "| Capability | Generated API |\n"
                + "| --- | --- |\n"
                + "| Select | `" + selection + "` |\n"
                + ("java-assist-query".equals(scope)
                    ? "| Entity access | `entity." + ReverseRelationNaming.getter(relation) + "()` |\n"
                        + "| Loaded state | `entity.isPropertyLoaded(\"" + ReverseRelationNaming.memberName(relation) + "\")` |\n"
                    : "")
                + "\n"
                + "Reverse relations are model-derived and never perform an implicit database query. "
                + "Select the relation explicitly before expression access. Apply query methods before "
                + "the executable purpose stage, then execute with exactly one trusted context.\n"
                + ("java-assist-query".equals(scope)
                    ? "\nUse the With overload to set an explicit child filter, stable ordering and per-parent "
                        + "limit; bound the parent request separately. A null member alone does not distinguish "
                        + "NotLoaded from a loaded empty relation. Inspect the loaded marker first.\n"
                    : "") + AdvancedQueryAssist.reverse(scope, relation);
    }

    private String fieldAssistType(FieldDescriptor field) {
        if (field.getFieldType() instanceof ObjectType objectType && objectType.getRefer() != null) {
            return "relation<" + objectType.getRefer().getName() + ">";
        }
        if (field.getFieldType() != null && field.getFieldType().getName() != null) {
            return field.getFieldType().getName();
        }
        return field.getType() == null || field.getType().isBlank() ? "unknown" : field.getType();
    }

    public void processMarkdownPreviewRequest(String path, GenerateContext generateContext, HttpServletResponse response)
            throws Exception {
        validatePreviewPath(path);
        String[] parts = path.split("/");
        String scope = parts[0];
        String fileName = resolvePreviewTemplateName(parts[parts.length - 1] + ".stg");
        String relativeTemplatePath =
                path.substring(scope.length() + 1, path.length() - parts[parts.length - 1].length())
                        + fileName;

        validateTargetSafe(scope);

        String templateContent = readPreviewTemplate(scope, relativeTemplatePath, fileName);
        String contentType = path.endsWith(".html") ? "text/html;charset=utf-8" : "text/markdown;charset=utf-8";

        if (templateContent == null || templateContent.isEmpty()) {
            response.setStatus(404);
            response.setContentType(contentType);
            response.getWriter()
                    .write("## ❌ Error\n\nTemplate `" + fileName + "` not found in `" + scope + "`.\n");
            response.getWriter().flush();
            return;
        }

        response.setContentType(contentType);
        Domain domain = wrapPreviewDomain(fileName, parseDomain(generateContext));
        ST st = createTemplate(templateContent, response);
        if (st == null) {
            return;
        }

        addIfAccepted(st, "domain", domain);
        response.getWriter().write(st.render());
        response.getWriter().flush();
    }

    private void validatePreviewPath(String path) {
        if (path == null || path.indexOf('\\') >= 0) {
            throw new SecurityException("Preview path is invalid");
        }
        String[] parts = path.split("/", -1);
        if (parts.length < 2) {
            throw new SecurityException("Preview path must contain a target and a file");
        }
        for (String part : parts) {
            if (part.isEmpty() || part.equals(".") || part.equals("..")) {
                throw new SecurityException("Preview path contains an invalid segment");
            }
        }
    }

    private Domain parseDomain(GenerateContext generateContext) throws Exception {
        BaseDomainManager baseDomainManager = new BaseDomainManager();
        String domainName = baseDomainManager.parse(generateContext);
        return baseDomainManager.getDomain(domainName);
    }

    private ST createTemplate(String templateContent, HttpServletResponse response) throws Exception {
        STGroup group = new STGroup('<', '>');
        group.registerModelAdaptor(
                com.skynet.codegenerator.meta.SKYNETObject.class,
                new com.skynet.codegenerator.meta.SKYNETObjectAdaptor());

        if (templateContent.contains("::=")) {
            STGroupString groupString = new STGroupString("preview", templateContent, '<', '>');
            groupString.registerModelAdaptor(
                    com.skynet.codegenerator.meta.SKYNETObject.class,
                    new com.skynet.codegenerator.meta.SKYNETObjectAdaptor());
            ST st = groupString.getInstanceOf("index");
            if (st == null) {
                response.setStatus(400);
                response.getWriter().write("## ❌ Error\n\nTemplate must contain an 'index' definition.");
                response.getWriter().flush();
            }
            return st;
        }
        return new ST(group, templateContent);
    }

    private boolean addToolApiModuleContent(
            ST st, String scope, String objectName, HttpServletResponse response) throws IOException {
        String docPath = "generator/" + scope + "/docs/" + objectName + ".md";
        String moduleContent = readClasspathUtf8(docPath);
        if (moduleContent == null || moduleContent.isEmpty()) {
            response.setStatus(404);
            response.getWriter().write(
                    "## ❌ Error\n\nUnknown Tool API module `" + objectName + "`.\n");
            response.getWriter().flush();
            return false;
        }
        addIfAccepted(st, "moduleContent", moduleContent);
        return true;
    }

    private Domain wrapPreviewDomain(String fileName, Domain domain) {
        if (fileName.equals("data-design.stg")) {
            return wrapDomain(new com.skynet.codegenerator.doc.DataDesignGenerator(), domain);
        }
        if (fileName.equals("data-design-react.stg")) {
            return wrapDomain(new com.skynet.codegenerator.doc.DataDesignReactGenerator(), domain);
        }
        if (fileName.equals("model-view.stg")) {
            return wrapDomain(new com.skynet.codegenerator.doc.ModelViewGenerator(), domain);
        }
        return domain;
    }

    private Domain wrapDomain(AbstractGenerator generator, Domain domain) {
        try {
            java.lang.reflect.Method method = AbstractGenerator.class.getDeclaredMethod("wrapDomain", Domain.class);
            method.setAccessible(true);
            return (Domain) method.invoke(generator, domain);
        } catch (Exception e) {
            return domain;
        }
    }

    private String resolvePreviewTemplateName(String fileName) {
        if (fileName.equals("model-view.html.stg")) {
            return "model-view.stg";
        }
        if (fileName.equalsIgnoreCase("data-design.md.stg")
                || fileName.equalsIgnoreCase("data-design.MD.stg")
                || fileName.equals("data-design.html.stg")) {
            return "data-design.stg";
        }
        if (fileName.equals("data-design-react.html.stg")) {
            return "data-design-react.stg";
        }
        return fileName;
    }

    private File findFile(File folder, String fileName) {
        if (folder == null || !folder.exists()) {
            return null;
        }
        File[] files = folder.listFiles();
        if (files == null) {
            return null;
        }
        for (File file : files) {
            if (file.isDirectory()) {
                File found = findFile(file, fileName);
                if (found != null) {
                    return found;
                }
            } else if (file.getName().equals(fileName)) {
                return file;
            }
        }
        return null;
    }

    private String readPreviewTemplate(String scope, String relativePath, String fileName) {
        File externalTemplate = new File(targetFolder(scope), relativePath);
        if (!externalTemplate.isFile()) {
            externalTemplate = findFile(targetFolder(scope), fileName);
        }
        if (externalTemplate != null && externalTemplate.isFile()) {
            return FileUtil.readUtf8String(externalTemplate);
        }
        String exactTemplate = readClasspathUtf8("generator/" + scope + "/" + relativePath);
        if (exactTemplate != null && !exactTemplate.isEmpty()) {
            return exactTemplate;
        }
        return readClasspathUtf8("generator/" + scope + "/" + fileName);
    }

    private boolean targetExists(String rootTarget) {
        File externalTarget = targetFolder(rootTarget);
        if (externalTarget.exists() && externalTarget.isDirectory()) {
            return true;
        }
        return classpathResourceExists("generator/" + rootTarget + "/");
    }

    private boolean classpathResourceExists(String resourcePath) {
        return Thread.currentThread().getContextClassLoader().getResource(resourcePath) != null
                || TemplatePreviewService.class.getClassLoader().getResource(resourcePath) != null;
    }

    private String readClasspathUtf8(String resourcePath) {
        try {
            return ResourceUtil.readUtf8Str("classpath:" + resourcePath);
        } catch (Exception e) {
            return null;
        }
    }

    private File targetFolder(String rootTarget) {
        String configuredRoot = System.getProperty("teaql.generator.templateRoot");
        if (configuredRoot == null || configuredRoot.trim().isEmpty()) {
            configuredRoot = System.getenv("TEAQL_GENERATOR_TEMPLATE_ROOT");
        }
        if (configuredRoot == null || configuredRoot.trim().isEmpty()) {
            return new File("__teaql_no_external_template_root__/" + rootTarget);
        }
        return new File(configuredRoot, rootTarget);
    }

    private String rootTarget(String target) {
        int slashIndex = target.indexOf('/');
        if (slashIndex > 0) {
            return target.substring(0, slashIndex);
        }
        return target;
    }

    private void addIfAccepted(ST st, String name, Object value) {
        try {
            st.add(name, value);
        } catch (IllegalArgumentException e) {
            // Some preview templates intentionally expose only a subset of attributes.
        }
    }
}
