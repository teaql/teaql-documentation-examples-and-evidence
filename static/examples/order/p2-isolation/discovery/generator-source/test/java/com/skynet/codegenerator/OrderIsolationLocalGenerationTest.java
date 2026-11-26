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
public class OrderIsolationLocalGenerationTest {
    private static String hash(byte[] bytes) throws Exception { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes)); }
    @Test public void evaluateThenGenerateSevenIsolationWorkspaces() throws Exception {
        Path model=Path.of(System.getProperty("order.isolation.model"));
        Path output=Path.of(System.getProperty("order.isolation.output"));
        Path evidence=Path.of(System.getProperty("order.isolation.evidence"));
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
        String[] scopes={"ensure-schema","runtime-custom","create/commerce_platform","create/customer_order","create/order_item","update/commerce_platform","update/customer_order","update/order_item","query/commerce_platform","query/customer_order","query/order_item","expression/commerce_platform","expression/customer_order","expression/order_item","list-page/customer_order","query/commerce_platform.id","query/commerce_platform.tenant_key","query/customer_order.commerce_platform","query/customer_order.buyer_reference","query/customer_order.order_number","query/customer_order.id","query/customer_order.order_note","query/customer_order.order_item_list","query/customer_order.total_minor","query/order_item.customer_order","query/order_item.id"};
        for(String language:System.getProperty("order.isolation.languages","java,rust,typescript,python,golang,dotnet,swift").split(",")) {
            Path directory=output.resolve(language);Files.createDirectories(directory);
            Map<String,String> generated=new TreeMap<>();
            for(String target:new String[]{language+"-lib-core",language+"-app-console"}){
                Path base=directory.resolve(target);Files.createDirectories(base);
                for(GeneratedFile file:new GenerateController().generateDomainFiles(outcome.domain(),target)){
                    Path destination=base.resolve(file.getPath()).normalize();assertTrue(destination.startsWith(base));
                    Files.createDirectories(destination.getParent());Files.write(destination,file.getData());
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
                Path file=evidence.resolve(language).resolve(scope.replace('/','-')+".md");Files.createDirectories(file.getParent());Files.writeString(file,text);
            }
        }
    }
}
