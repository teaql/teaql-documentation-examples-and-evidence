package com.skynet.codegenerator;

import static org.junit.Assert.*;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import javax.servlet.http.HttpServletResponse;
import org.junit.Test;

public class OrderAssistDiscoveryTest {
    @Test public void orderGraphAssistDescribesEachNativeTransactionAndChildAccess() throws Exception {
        String input = System.getProperty("console.guide.model");
        byte[] model = input == null ? """
                <root name="order-assist-service" org="example" data_service="sqlite">
                  <commerce_platform name="Order Platform"/>
                  <customer_order commerce_platform="commerce_platform()" order_number="ORDER-001"/>
                  <order_item customer_order="customer_order()" quantity="2"/>
                </root>
                """.getBytes(StandardCharsets.UTF_8) : Files.readAllBytes(Path.of(input));
        GenerateContext context = new GenerateContext(null,"model.xml");
        context.setEntranceFile("model.xml"); context.appendFile("model.xml",model);
        String output = System.getProperty("console.guide.output");
        for (String language : List.of("java","rust","typescript","python","golang","dotnet","swift")) {
            for (String scope : List.of("update/customer_order","query/customer_order.order_item_list")) {
                StringWriter buffer = new StringWriter(); PrintWriter writer = new PrintWriter(buffer);
                HttpServletResponse response = (HttpServletResponse) Proxy.newProxyInstance(getClass().getClassLoader(),
                        new Class[]{HttpServletResponse.class},(proxy,method,args)->method.getName().equals("getWriter")?writer:null);
                new TemplatePreviewService().processAssistRequest(language+"-assist-"+scope,context,response);
                String text = buffer.toString();
                assertTrue(text.contains("order_item_list"));
                if (scope.startsWith("update")) {
                    assertTrue(text.contains("Multi-entity graph update"));
                    assertTrue(text.contains("optimistic conflict"));
                    if(language.equals("rust")) assertTrue(text.contains("transaction.save_audited"));
                }
                if(output!=null) {
                    Path target=Path.of(output,language,"workspace-assist",scope.replace('/','-')+".md");
                    Files.createDirectories(target.getParent()); Files.writeString(target,text);
                }
            }
        }
    }
}
