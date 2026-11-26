package com.skynet.codegenerator;

import static org.junit.Assert.*;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.lang.reflect.Proxy;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.servlet.http.HttpServletResponse;
import org.junit.Test;

/** Offline, model-aware contracts for the Order retained-page and summary consumers. */
public class OrderInsightsAssistTest {
    @Test public void renderOrderInsightsContractsForSevenLanguages() throws Exception {
        String input=System.getProperty("order.insights.model"), output=System.getProperty("order.insights.output");
        byte[] model=input==null ? """
            <root name="order-insights-service" org="example" data_service="sqlite">
              <commerce_platform name="Example Order Platform"/>
              <order_status commerce_platform="commerce_platform()" id="id()" name="string()" code="string()" display_order="number()" _constant="true">
                <_value id="1001" name="Draft" code="DRAFT" display_order="1"/>
              </order_status>
              <customer_order commerce_platform="commerce_platform()" order_status="order_status()" order_number="ORD-001" buyer_reference="BUYER-A" currency_code="USD" total_minor="3950"/>
              <order_item customer_order="customer_order()" sku_code="SKU-NOTEBOOK" line_total_minor="2500"/>
            </root>
            """.getBytes(java.nio.charset.StandardCharsets.UTF_8):Files.readAllBytes(Path.of(input));
        GenerateContext context=new GenerateContext(null,"model.xml");
        context.setEntranceFile("model.xml");context.appendFile("model.xml",model);
        // Entity/action contracts precede the fields used by the consumer.
        String[] scopes={"query/customer_order","query/order_item","query/order_status","list-page/customer_order",
            "expression/customer_order","expression/order_status","expression/order_item",
            "query/customer_order.id","query/customer_order.order_number","query/customer_order.buyer_reference",
            "query/customer_order.currency_code","query/customer_order.total_minor","query/customer_order.order_status",
            "query/customer_order.order_item_list","query/order_item.id","query/order_item.sku_code",
            "query/order_item.line_total_minor","query/order_status.code","query/order_status.display_order","query/order_status.customer_order_list"};
        for(String language:new String[]{"java","rust","typescript","python","golang","dotnet","swift"}) {
            for(String scope:scopes) {
                StringWriter buffer=new StringWriter();PrintWriter writer=new PrintWriter(buffer);
                HttpServletResponse response=(HttpServletResponse)Proxy.newProxyInstance(getClass().getClassLoader(),new Class[]{HttpServletResponse.class},
                    (proxy,method,args)->method.getName().equals("getWriter")?writer:null);
                new TemplatePreviewService().processAssistRequest(language+"-assist-"+scope,context,response);
                String text=buffer.toString();assertTrue(language+":"+scope,text.length()>150);
                assertFalse(language+":"+scope,text.contains("No matching"));
                if(scope.equals("list-page/customer_order"))assertTrue(language,text.contains("ID_SET_BUILD"));
                if(scope.equals("query/customer_order"))assertTrue(language,text.contains("Aggregate result contract"));
                if(output!=null) {
                    Path target=Path.of(output,language,scope.replace('/','-')+".md");
                    Files.createDirectories(target.getParent());Files.writeString(target,text);
                }
            }
        }
    }
}
