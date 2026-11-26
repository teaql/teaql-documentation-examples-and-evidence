package com.skynet.codegenerator;

import static org.junit.Assert.*;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.lang.reflect.Proxy;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.servlet.http.HttpServletResponse;
import org.junit.Test;

/** Render the retained pagination Assist repair for the exact Order consumer model. */
public class OrderPaginationAssistTest {
    @Test public void orderPaginationPlansAreAvailableInAllSevenLanguages() throws Exception {
        String input = System.getProperty("order.pagination.model"), output = System.getProperty("order.pagination.output");
        byte[] model = input == null ? """
            <root name="order-pages-service" org="example" data_service="sqlite">
              <commerce_platform name="Order Platform"/>
              <customer_order commerce_platform="commerce_platform()" order_number="ORDER-001" total_minor="3950"/>
            </root>
            """.getBytes(java.nio.charset.StandardCharsets.UTF_8) : Files.readAllBytes(Path.of(input));
        GenerateContext context = new GenerateContext(null, "model.xml");
        context.setEntranceFile("model.xml"); context.appendFile("model.xml", model);
        for (String language : new String[]{"java","rust","typescript","python","golang","dotnet","swift"}) {
            StringWriter buffer = new StringWriter(); PrintWriter writer = new PrintWriter(buffer);
            HttpServletResponse response = (HttpServletResponse) Proxy.newProxyInstance(getClass().getClassLoader(),
                    new Class[]{HttpServletResponse.class}, (proxy,method,args)->method.getName().equals("getWriter") ? writer : null);
            new TemplatePreviewService().processAssistRequest(language+"-assist-list-page/customer_order",context,response);
            String text = buffer.toString();
            assertTrue(language,text.contains("Customer Order"));
            for (String contract : new String[]{"Optional pagination plans","CURSOR_SEEK","OFFSET_FALLBACK:FIRST_PAGE","ID_SET_BUILD","ID_SET_FALLBACK_LIMIT_EXCEEDED"})
                assertTrue(language+": "+contract,text.contains(contract));
            if (output != null) {
                Path target=Path.of(output,language,"workspace-list-page-customer_order.md");
                Files.createDirectories(target.getParent());Files.writeString(target,text);
            }
        }
    }
}
