package com.example.orderworkflowservice;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.example.orderworkflowservice.customerorder.CustomerOrder;
import com.example.orderworkflowservice.orderitem.OrderItem;
import io.teaql.core.UserContext;
import java.nio.file.Path;
import java.util.*;
import java.util.function.Supplier;

/** Application-owned Order acceptance; generated library files are unchanged. */
public final class OrderCheck {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String SEED = "Seed the Order workflow fixture";
    private static final String EDIT = "Edit draft Order quantity and totals atomically";
    private static Map<String,Object> object(Object... pairs) {
        var result = new LinkedHashMap<String,Object>();
        for (int i=0;i<pairs.length;i+=2) result.put((String)pairs[i],pairs[i+1]);
        return result;
    }
    private static void require(boolean value, String message) {
        if (!value) throw new IllegalStateException(message);
    }
    private static void report(String name, Object value) throws Exception {
        System.out.println("ORDER_CASE " + JSON.writeValueAsString(object("case",name,"value",value)));
    }
    private static CustomerOrder load(UserContext context) {
        var rows = Q.customerOrders().withOrderNumberIs("ORD-2026-1001").withOrderStatusIsDraft()
            .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(101))
            .limit(2).comment("Load full draft order and complete bounded items")
            .purpose("Validate and edit one draft order").executeForList(context);
        require(rows.size()==1,"Expected one draft order");
        require(rows.get(0).getOrderItemList().size()<=100,"Order item limit exceeded");
        return rows.get(0);
    }
    private static List<Object> graph(UserContext context) {
        var rows = Q.customerOrders().orderByOrderNumberAscending().orderByIdAscending()
            .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(101))
            .limit(10).comment("Read bounded orders with full item graphs")
            .purpose("Verify persisted Order workflow results").executeForList(context);
        var result = new ArrayList<Object>();
        for (var order : rows) {
            var children = new ArrayList<Object>();
            for (var item : order.getOrderItemList()) {
                var e=E.orderItem(item);
                children.add(object("sku",e.getSkuCode().eval(),"productName",e.getProductName().eval(),
                    "quantity",e.getQuantity().eval(),"unitPriceMinor",e.getUnitPriceMinor().eval(),
                    "lineTotalMinor",e.getLineTotalMinor().eval(),"version",e.getVersion().eval()));
            }
            var e=E.customerOrder(order);
            result.add(object("orderNumber",e.getOrderNumber().eval(),"totalMinor",e.getTotalMinor().eval(),
                "note",e.getOrderNote().eval(),"version",e.getVersion().eval(),"items",children));
        }
        return result;
    }
    private static void edit(UserContext context, double quantity, boolean rollback) {
        if (!Double.isFinite(quantity) || quantity!=Math.rint(quantity) || quantity<1 || quantity>100)
            throw new IllegalArgumentException("Quantity must be an integer in [1, 100]");
        var order=load(context);
        require("USD".equals(E.customerOrder(order).getCurrencyCode().eval()),"Expected USD");
        OrderItem changed=null; int total=0;
        for (var item : order.getOrderItemList()) {
            var e=E.orderItem(item); int price=e.getUnitPriceMinor().eval();
            int units=e.getQuantity().eval();
            require(price>=0 && price<=100000 && units>=1 && units<=100,"Invalid stored money or quantity");
            require(e.getLineTotalMinor().eval()==Math.multiplyExact(units,price),"Invalid stored line total");
            if ("SKU-NOTEBOOK".equals(e.getSkuCode().eval())) {
                require(changed==null,"Duplicate target SKU"); changed=item; units=(int)quantity;
            }
            total=Math.addExact(total,Math.multiplyExact(units,price));
        }
        require(changed!=null && total<=1000000000,"Invalid edit total");
        if (rollback) {
            var winner=Q.orderItems().withIdIs(E.orderItem(changed).getId().eval()).limit(2)
                .comment("Load independent item revision").purpose("Probe atomic rollback on stale child").executeForOne(context);
            Objects.requireNonNull(winner).updateProductName("Notebook (concurrent winner)");
            winner.auditAs("Advance Order item before stale graph probe").save(context);
        }
        changed.updateQuantity((int)quantity);
        changed.updateLineTotalMinor(Math.multiplyExact((int)quantity,E.orderItem(changed).getUnitPriceMinor().eval()));
        order.updateTotalMinor(total);
        System.out.println("ORDER_GRAPH_ATTEMPT");
        order.auditAs(EDIT).save(context);
    }
    private static Object missing(Supplier<?> expression) {
        try { expression.get(); }
        catch (RuntimeException error) { return object("type",error.getClass().getName(),"message",error.toString()); }
        throw new IllegalStateException("NotLoaded expression unexpectedly succeeded");
    }
    // Two independent processes retain the fully loaded original version until release.
    private static void worker(UserContext context) throws Exception {
        String worker=System.getenv("ORDER_WORKER"), target=System.getenv("ORDER_TARGET"), note=System.getenv("ORDER_NOTE");
        var rows=Q.customerOrders().withOrderNumberIs(target).limit(2)
            .comment("Load complete Order before write barrier").purpose("Retain original version for concurrent note update").executeForList(context);
        require(rows.size()==1,"Expected one worker order");
        var order=rows.get(0);
        var result=object("worker",worker,"target",target,"note",note,"pid",ProcessHandle.current().pid(),
            "observedVersion",E.customerOrder(order).getVersion().eval(),"observedNote",E.customerOrder(order).getOrderNote().eval());
        var barrier=Path.of(System.getenv("ORDER_BARRIER"));
        var temporary=barrier.resolve(worker+".tmp");
        java.nio.file.Files.writeString(temporary,JSON.writeValueAsString(result));
        java.nio.file.Files.move(temporary,barrier.resolve(worker+".ready"));
        long deadline=System.nanoTime()+java.util.concurrent.TimeUnit.SECONDS.toNanos(45);
        while(!java.nio.file.Files.exists(barrier.resolve(System.getenv("ORDER_RELEASE")))) {
            require(System.nanoTime()<deadline,"Worker barrier timeout"); Thread.sleep(10);
        }
        order.updateOrderNote(note);
        String outcome="committed", reason="";
        try { order.auditAs("Revise Order note with optimistic version").save(context); }
        catch(io.teaql.core.ConcurrentModifyException error) { outcome="conflict";reason=error.toString(); }
        result.put("outcome",outcome);result.put("conflictReason",reason);
        System.out.println("ORDER_WORKER "+JSON.writeValueAsString(result));
    }

    public static void run(String phase, UserContext context) {
        try { execute(phase,context); }
        catch (Exception error) { throw new IllegalStateException("Order verification failed",error); }
    }
    private static void execute(String phase, UserContext context) throws Exception {
        switch (phase) {
            case "bootstrap": break;
            case "seed": {
                var fixture=JSON.readTree(Path.of(System.getenv("ORDER_FIXTURE")).toFile());
                var roots=Q.commercePlatformsWithMinimalFields().limit(2)
                    .comment("Read initialized commerce root").purpose("Seed Order fixture").executeForList(context);
                require(roots.size()==1,"Expected one commerce root");
                for (var input:fixture.get("orders")) {
                    var order=Q.customerOrders().comment("Create fixture order").purpose("Seed Order workflow").newEntity(context);
                    order.updateCommercePlatform(roots.get(0)); order.updateOrderStatusToDraft();
                    order.updateOrderNumber(input.get("order_number").asText());
                    order.updateBuyerReference(input.get("buyer_reference").asText());
                    order.updateCurrencyCode(input.get("currency_code").asText());
                    order.updateTotalMinor(input.get("total_minor").asInt());
                    order.updateOrderNote(input.get("order_note").isNull()?null:input.get("order_note").asText());
                    order.auditAs(SEED).save(context);
                    for(var line:input.get("items")) {
                        var item=Q.orderItems().comment("Create fixture order item").purpose("Seed Order workflow").newEntity(context);
                        item.updateCustomerOrder(order); item.updateSkuCode(line.get("sku_code").asText());
                        item.updateProductName(line.get("product_name").asText()); item.updateQuantity(line.get("quantity").asInt());
                        item.updateUnitPriceMinor(line.get("unit_price_minor").asInt()); item.updateLineTotalMinor(line.get("line_total_minor").asInt());
                        item.auditAs(SEED).save(context);
                    }
                }
                break;
            }
            // scenario: draft-graph, restart-readback
            case "worker": worker(context); break;
            case "p1-read": case "draft-graph": case "restart-readback": report(phase,graph(context)); break;
            // scenario: note-value, note-null, note-empty
            case "note-value": case "note-null": case "note-empty": {
                String number=phase.equals("note-null")?"ORD-2026-1002":phase.equals("note-empty")?"ORD-2026-1003":"ORD-2026-1001";
                var order=Q.customerOrdersWithMinimalFields().selectOrderNote().withOrderNumberIs(number).limit(2)
                    .comment("Select nullable order note").purpose("Verify loaded note and null-only default").executeForOne(context);
                var expression=E.customerOrder(Objects.requireNonNull(order)).getOrderNote();
                report(phase,object("value",expression.eval(),"fallback",expression.orIfNull("No note"))); break;
            }
            // scenario: note-not-loaded
            case "note-not-loaded": {
                var order=Q.customerOrdersWithMinimalFields().selectOrderNumber().withOrderNumberIs("ORD-2026-1001").limit(2)
                    .comment("Omit order note from projection").purpose("Expose missing-field errors").executeForOne(context);
                var expression=E.customerOrder(Objects.requireNonNull(order)).getOrderNote();
                report(phase,object("eval",missing(()->expression.eval()),"fallback",missing(()->expression.orIfNull("No note")))); break;
            }
            // scenario: invalid-quantity
            case "invalid-quantity": {
                var results=new ArrayList<Object>();
                for(double quantity:new double[]{0,-1,1.5,101}) {
                    try { edit(context,quantity,false); throw new IllegalStateException("Invalid quantity accepted"); }
                    catch(IllegalArgumentException error) { results.add(object("quantity",quantity,"rejected",true,"reason",error.getMessage())); }
                }
                report(phase,results); break;
            }
            // scenario: draft-edit
            case "draft-edit": edit(context,3,false); report(phase,graph(context)); break;
            case "rollback-probe": {
                try { edit(context,3,true); throw new IllegalStateException("Stale child accepted"); }
                catch(io.teaql.core.ConcurrentModifyException error) { report(phase,object("rejected",true,"reason",error.toString())); }
                break;
            }
            default: throw new IllegalArgumentException("Unknown phase: "+phase);
        }
        System.out.println("ORDER_OK phase="+phase);
    }
}
