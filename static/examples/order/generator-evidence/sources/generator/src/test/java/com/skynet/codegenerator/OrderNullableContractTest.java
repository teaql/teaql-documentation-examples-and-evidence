package com.skynet.codegenerator;

import static org.junit.Assert.*;
import com.skynet.codegenerator.meta.BaseDomainManager;
import com.skynet.codegenerator.meta.Domain;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.Test;

public class OrderNullableContractTest {
    @Test public void nullableScalarSettersAcceptNullAndRequiredSettersStayRequired() throws Exception {
        String input = System.getProperty("console.guide.model");
        byte[] xml = input == null ? """
          <root name="nullable-service" org="example" data_service="sqlite">
            <commerce_platform name="Platform"/>
            <customer_order commerce_platform="commerce_platform()" order_number="ORDER-1" order_note="string()?"/>
          </root>
          """.getBytes(StandardCharsets.UTF_8) : Files.readAllBytes(Path.of(input));
        GenerateContext context = new GenerateContext("typescript-app-console","model.xml");
        context.setEntranceFile("model.xml"); context.appendFile("model.xml",xml);
        BaseDomainManager manager = new BaseDomainManager();
        Domain domain = manager.getDomain(manager.parse(context));
        var files = new DomainGenerationService().generateDomainFiles(domain,"typescript-app-console");
        var entity = files.stream().filter(f->f.getPath().endsWith("models/CustomerOrder.ts")).findFirst().orElseThrow();
        String text = new String(entity.getData(),StandardCharsets.UTF_8);
        assertTrue(text.contains("updateOrderNote(value: string | null)"));
        assertTrue(text.contains("orderNote?: string | null;"));
        assertTrue(text.contains("updateOrderNumber(value: string)"));
        String output=System.getProperty("order.typescript.output");
        if(output!=null) for(var file:files) {
            Path target=Path.of(output).resolve(file.getPath());
            Files.createDirectories(target.getParent()); Files.write(target,file.getData());
        }
    }
}
