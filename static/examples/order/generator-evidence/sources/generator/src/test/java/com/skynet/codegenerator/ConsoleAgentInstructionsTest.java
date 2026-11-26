package com.skynet.codegenerator;

import static org.junit.Assert.*;
import com.skynet.codegenerator.meta.BaseDomainManager;
import com.skynet.codegenerator.meta.Domain;
import com.skynet.codegenerator.workspace.ConsoleAgentInstructionsGenerator;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.Test;

public class ConsoleAgentInstructionsTest {
    private Domain model(byte[] xml) throws Exception {
        GenerateContext context = new GenerateContext("java-app-console", "model.xml");
        context.setEntranceFile("model.xml");
        context.appendFile("model.xml", xml);
        BaseDomainManager manager = new BaseDomainManager();
        return manager.getDomain(manager.parse(context));
    }

    @Test public void allSevenConsoleArchivesContainAnApplicationGuide() throws Exception {
        Domain domain = model("""
                <root name="guide-order-service" org="example" data_service="sqlite">
                  <commerce_platform name="Guide Platform"/>
                  <customer_order commerce_platform="commerce_platform()" order_number="GUIDE-001"/>
                </root>
                """.getBytes(StandardCharsets.UTF_8));
        for (String language : List.of("java", "rust", "golang", "typescript", "python", "dotnet", "swift")) {
            var guides = new DomainGenerationService().generateDomainFiles(domain, language + "-app-console")
                    .stream().filter(file -> file.getPath().equals("AGENTS.md")).toList();
            assertEquals(language, 1, guides.size());
            String text = new String(guides.get(0).getData(), StandardCharsets.UTF_8);
            assertTrue(language, text.contains(language + "-assist-"));
        }
    }

    @Test public void newGuidesKeepProgressiveDiscoveryAndExecutionBoundaries() throws Exception {
        Domain domain = model("""
                <root name="guide-order-service" org="example" data_service="sqlite">
                  <commerce_platform name="Guide Platform"/>
                  <customer_order commerce_platform="commerce_platform()" order_number="GUIDE-001"/>
                </root>
                """.getBytes(StandardCharsets.UTF_8));
        for (String language : List.of("typescript", "python", "dotnet", "swift")) {
            ConsoleAgentInstructionsGenerator generator = new ConsoleAgentInstructionsGenerator();
            generator.setCurrentScope(language + "-app-console");
            String text = new String(generator.generate(domain).get(0).getData(), StandardCharsets.UTF_8);
            for (String marker : List.of("customer_order", "MISSING_ASSIST", "<entity>.<field>", "non-empty audit",
                    "Keep generated domain-library files unchanged", "NotLoaded", "published-runtime")) {
                assertTrue(language + ": " + marker, text.contains(marker));
            }
        }
    }

    @Test public void materializeRequestedModelGuides() throws Exception {
        String input = System.getProperty("console.guide.model");
        String output = System.getProperty("console.guide.output");
        if (input == null && output == null) return;
        assertNotNull(input); assertNotNull(output);
        Domain domain = model(Files.readAllBytes(Path.of(input)));
        for (String language : List.of("golang", "typescript", "python", "dotnet", "swift")) {
            GeneratedFile guide = new DomainGenerationService().generateDomainFiles(domain, language + "-app-console")
                    .stream().filter(file -> file.getPath().equals("AGENTS.md")).findFirst().orElseThrow();
            Path target = Path.of(output, language, language + "-app-console", "AGENTS.md");
            Files.createDirectories(target.getParent());
            Files.write(target, guide.getData());
        }
    }
}
