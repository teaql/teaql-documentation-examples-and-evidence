package com.skynet.codegenerator;

import static org.junit.Assert.*;
import com.skynet.codegenerator.evaluation.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.*;
import java.lang.reflect.Proxy;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import javax.servlet.http.HttpServletResponse;
import org.junit.Test;

/** Exact-model offline evaluation, generation and progressive Assist discovery. */
public class OrderStockLocalGenerationTest {
    private static String hash(byte[] bytes) throws Exception { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes)); }
    @Test public void evaluateThenGenerateSevenStockWorkspaces() throws Exception {
        Path model=Path.of(System.getProperty("order.stock.model"));
        Path output=Path.of(System.getProperty("order.stock.output"));
        Path evidence=Path.of(System.getProperty("order.stock.evidence"));
        Files.createDirectories(evidence);
        byte[] bytes=Files.readAllBytes(model);
        GenerateContext context=new GenerateContext(null,"model.xml");
        context.setEntranceFile("model.xml");context.appendFile("model.xml",bytes);
        var outcome=new KsmlEvaluationService().evaluateOutcome(context);
        var evaluation=outcome.response();
        Files.writeString(evidence.resolve("evaluation.md"),new KsmlEvaluationReportRenderer().renderMarkdownReport(evaluation));
        Map<String,Object> counts=Map.of("mode","local-generator-evaluation","modelSha256",hash(bytes),"errors",evaluation.getErrors().size(),"warnings",evaluation.getWarnings().size(),"suggestions",evaluation.getSuggestions().size(),"skippedRules",outcome.skippedRules());
        new ObjectMapper().writerWithDefaultPrettyPrinter().writeValue(evidence.resolve("evaluation.json").toFile(),counts);
        assertEquals("Inspect the saved local evaluation before generation",0,evaluation.getErrors().size());
        assertNotNull(outcome.domain());
        String[] scopes={"ensure-schema","runtime-custom","create/commerce_platform","create/customer_order","create/order_item","create/inventory","create/stock_reservation","update/commerce_platform","update/customer_order","update/inventory","query/commerce_platform","query/customer_order","query/inventory","query/stock_reservation","query/order_item","expression/commerce_platform","expression/customer_order","expression/inventory","expression/stock_reservation","expression/order_item","query/commerce_platform.id","query/commerce_platform.tenant_key","query/commerce_platform.reservation_sequence","query/commerce_platform.customer_order_list","query/commerce_platform.inventory_list","query/commerce_platform.stock_reservation_list","query/customer_order.commerce_platform","query/customer_order.buyer_reference","query/customer_order.order_number","query/customer_order.order_status","query/customer_order.order_item_list","query/customer_order.id","query/order_item.customer_order","query/order_item.sku_code","query/order_item.quantity","query/inventory.commerce_platform","query/inventory.sku_code","query/inventory.available_quantity","query/inventory.reserved_quantity","query/inventory.id","query/stock_reservation.commerce_platform","query/stock_reservation.request_key","query/stock_reservation.buyer_reference","query/stock_reservation.inventory","query/stock_reservation.customer_order","query/stock_reservation.quantity","query/stock_reservation.id","query/stock_reservation.order_number","query/stock_reservation.sku_code"};
        for(String language:System.getProperty("order.stock.languages","java,rust,typescript,python,golang,dotnet,swift").split(",")) {
            Path directory=output.resolve(language);Files.createDirectories(directory);
            Map<String,String> generated=new TreeMap<>();
            for(String target:new String[]{language+"-lib-core",language+"-app-console"}){
                Path base=directory.resolve(target);Files.createDirectories(base);
                for(GeneratedFile file:new GenerateController().generateDomainFiles(outcome.domain(),target)){
                    Path destination=base.resolve(file.getPath()).normalize();assertTrue(destination.startsWith(base));
                    Files.createDirectories(destination.getParent());Files.write(destination,file.getData());
                    if(language.equals("java") && file.getPath().endsWith("commerceplatform/CommercePlatform.java")) {
                        String source = new String(file.getData(), java.nio.charset.StandardCharsets.UTF_8);
                        assertTrue(source.contains("this.stockReservationList == null") || source.contains("null == this.stockReservationList"));
                        assertTrue(source.contains("this.stockReservationList.isEmpty()"));
                    }
                    generated.put(directory.relativize(destination).toString(),hash(file.getData()));
                }
            }
            new ObjectMapper().writerWithDefaultPrettyPrinter().writeValue(directory.resolve("generated-files.json").toFile(),generated);
            new ObjectMapper().writerWithDefaultPrettyPrinter().writeValue(directory.resolve("generation.json").toFile(),Map.of("status","PASS","mode","local-generator","modelSha256",hash(bytes),"targets",List.of(language+"-lib-core",language+"-app-console")));
            for(String scope:scopes){
                StringWriter buffer=new StringWriter();PrintWriter writer=new PrintWriter(buffer);
                HttpServletResponse response=(HttpServletResponse)Proxy.newProxyInstance(getClass().getClassLoader(),new Class[]{HttpServletResponse.class},(p,m,a)->m.getName().equals("getWriter")?writer:null);
                new TemplatePreviewService().processAssistRequest(language+"-assist-"+scope,context,response);
                String text=buffer.toString();assertTrue(language+":"+scope,text.length()>100);assertFalse(text.contains("No matching"));
                if(language.equals("typescript")&&scope.equals("query/customer_order.commerce_platform")){assertTrue(text.contains("filterByCommercePlatform(id)"));assertFalse(text.contains("withCommercePlatformIs(id)"));}
                if(language.equals("java")&&scope.equals("update/commerce_platform"))assertTrue(text.contains("root.addStockReservation(child)"));
                if(language.equals("golang")&&scope.equals("update/commerce_platform"))assertTrue(text.contains("root.StockReservationList().Add(child)"));
                Path file=evidence.resolve(language).resolve(scope.replace('/','-')+".md");Files.createDirectories(file.getParent());Files.writeString(file,text);
            }
        }
    }
}
