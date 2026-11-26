package com.example.orderworkflowservice;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.example.orderworkflowservice.customerorder.CustomerOrder;
import io.teaql.core.UserContext;
import java.nio.file.*;
import java.util.*;

/** Server-owned facade: public requests never supply identity or policy. */
public final class OrderCheck {
 static final ObjectMapper JSON=new ObjectMapper();
 static final String SEED="Seed isolated tenant Order fixture",NOTE="Edit own tenant and buyer Order note",ITEM="Edit own tenant and buyer Order item label";
 record Session(String actor,String tenant,String buyer){}
 static final Map<String,Session> TRUSTED=Map.of("a",new Session("ACTOR-A","TENANT-A","BUYER-A"),"b",new Session("ACTOR-B","TENANT-A","BUYER-B"),"c",new Session("ACTOR-C","TENANT-B","BUYER-A"),"d",new Session("ACTOR-D","TENANT-B","BUYER-B"),"readonly",new Session("ACTOR-READ","TENANT-A","BUYER-A"));
 static class Denied extends RuntimeException {Denied(String code){super(code);}}
 static Map<String,Object> obj(Object... pairs){var r=new LinkedHashMap<String,Object>();for(int i=0;i<pairs.length;i+=2)r.put((String)pairs[i],pairs[i+1]);return r;}
 static boolean integer(Object n){return n instanceof Integer||n instanceof Long;}
 static int validate(String token,Map<String,Object> r){
  if(!TRUSTED.containsKey(token))throw new Denied("UNAUTHENTICATED");
  if(r.keySet().stream().anyMatch(Set.of("tenant","buyer","actor","permissions","policy","userContext")::contains))throw new Denied("FORGED_SCOPE");
  if(!Set.of("list","detail","items","summary","retained","edit-note","edit-item").contains(r.get("op"))||!Set.of("op","orderId","orderNumber","itemId","limit","patch").containsAll(r.keySet()))throw new Denied("INVALID_REQUEST");
  Object limit=r.getOrDefault("limit",2);if(!integer(limit)||((Number)limit).intValue()<1||((Number)limit).intValue()>2)throw new Denied("INVALID_BOUNDS");
  for(String k:List.of("orderId","itemId"))if(r.containsKey(k)&&(!integer(r.get(k))||((Number)r.get(k)).longValue()<=0))throw new Denied("INVALID_REQUEST");
  String op=(String)r.get("op");
  if(Set.of("detail","items","edit-note","edit-item").contains(op)&&!r.containsKey("orderId")&&!(r.get("orderNumber") instanceof String))throw new Denied("INVALID_REQUEST");
  if(Set.of("items","edit-item").contains(op)&&!r.containsKey("itemId"))throw new Denied("INVALID_REQUEST");
  if(op.startsWith("edit-")){
   if(token.equals("readonly"))throw new Denied("FORBIDDEN_OPERATION");String field=op.equals("edit-note")?"orderNote":"productName";
   if(!(r.get("patch") instanceof Map<?,?> patch)||!patch.keySet().equals(Set.of(field))||!(patch.get(field) instanceof String v)||v.isEmpty()||v.length()>80)throw new Denied("FORBIDDEN_FIELD");
  }else if(r.containsKey("patch"))throw new Denied("FORBIDDEN_FIELD");
  return ((Number)limit).intValue();
 }
 static Object row(CustomerOrder o){var e=E.customerOrder(o);var items=new ArrayList<Object>();for(var i:o.getOrderItemList())items.add(obj("id",E.orderItem(i).getId().eval(),"sku",E.orderItem(i).getSkuCode().eval(),"productName",E.orderItem(i).getProductName().eval(),"version",E.orderItem(i).getVersion().eval()));return obj("id",e.getId().eval(),"buyer",e.getBuyerReference().eval(),"orderNumber",e.getOrderNumber().eval(),"note",e.getOrderNote().eval(),"totalMinor",e.getTotalMinor().eval(),"version",e.getVersion().eval(),"items",items);}
 static Object pageRow(CustomerOrder o,boolean children){if(children)return row(o);var e=E.customerOrder(o);return obj("id",e.getId().eval(),"buyer",e.getBuyerReference().eval(),"orderNumber",e.getOrderNumber().eval(),"note",e.getOrderNote().eval(),"totalMinor",e.getTotalMinor().eval(),"version",e.getVersion().eval());}
 @SuppressWarnings("unchecked") static Object handle(UserContext context,String token,Map<String,Object> r){
  try{
   int limit=validate(token,r);String op=(String)r.get("op");var s=TRUSTED.get(token);
   var roots=Q.commercePlatforms().withTenantKeyIs(s.tenant()).limit(2).comment("Resolve tenant from trusted server session").purpose("Bind the authorized Order scope").executeForList(context);
   if(roots.size()!=1)throw new Denied("INVALID_TRUSTED_SCOPE");long root=E.commercePlatform(roots.get(0)).getId().eval();
   if(op.equals("summary")){
    var values=Q.customerOrders().filterByCommercePlatform(root).withBuyerReferenceIs(s.buyer()).countAs("count").sumTotalMinorAs("amount").limit(1).comment("Summarize only authorized Orders").purpose("Enforce tenant and buyer scope on aggregates").aggregation(context).toList();
    return obj("code","OK","actor",s.actor(),"tenant",s.tenant(),"buyer",s.buyer(),"count",values.get(0).get("count"),"amount",values.get(0).get("amount"));
   }
   var q=Q.customerOrders().filterByCommercePlatform(root).withBuyerReferenceIs(s.buyer()).orderByIdAscending();
   if(!op.equals("retained"))q.selectOrderItemListWith(Q.orderItems().orderByIdAscending().limit(3));
   if(r.containsKey("orderId"))q.withIdIs(((Number)r.get("orderId")).longValue());if(r.containsKey("orderNumber"))q.withOrderNumberIs((String)r.get("orderNumber"));
   if(op.equals("retained"))q.optimizePaginationWithIdSet("order-isolation-shared",300,20);
   var page=q.limit(limit).count().comment("Load authorized Orders and bounded owned items").purpose("Apply trusted tenant and buyer predicates before provider access").executeForList(context);
   if(Set.of("list","retained").contains(op)){var result=obj("code","OK","actor",s.actor(),"tenant",s.tenant(),"buyer",s.buyer(),"rows",page.stream().map(o->pageRow(o,!op.equals("retained"))).toList(),"total",page.getTotalCount());if(op.equals("retained"))result.put("plan",context.getAttribute(io.teaql.core.sql.portable.PortableSQLRepository.ID_SET_PLAN));return result;}
   if(page.size()!=1)throw new Denied("NOT_FOUND");var order=page.get(0);if(order.getOrderItemList().size()>2)throw new Denied("ITEM_LIMIT");
   var item=order.getOrderItemList().stream().filter(i->r.containsKey("itemId")&&E.orderItem(i).getId().eval()==((Number)r.get("itemId")).longValue()).findFirst().orElse(null);
   if(Set.of("items","edit-item").contains(op)&&item==null)throw new Denied("NOT_FOUND");
   if(op.equals("edit-note")){order.updateOrderNote((String)((Map<?,?>)r.get("patch")).get("orderNote"));order.auditAs(NOTE).save(context);return obj("code","OK","changed",true);}
   if(op.equals("edit-item")){item.updateProductName((String)((Map<?,?>)r.get("patch")).get("productName"));item.auditAs(ITEM).save(context);return obj("code","OK","changed",true);}
   var value=(Map<String,Object>)row(order);if(op.equals("items")){final long id=((Number)r.get("itemId")).longValue();value.put("items",((List<Map<String,Object>>)value.get("items")).stream().filter(i->((Number)i.get("id")).longValue()==id).toList());}
   return obj("code","OK","actor",s.actor(),"tenant",s.tenant(),"buyer",s.buyer(),"rows",List.of(value),"total",page.getTotalCount());
  }catch(Denied e){return obj("code",e.getMessage());}
 }
 static void seed(UserContext context){
  var roots=Q.commercePlatforms().limit(2).comment("Read initialized tenant root").purpose("Seed isolated Order fixture").executeForList(context);if(roots.size()!=1)throw new IllegalStateException("Expected initialized root");
  for(int n=0;n<2;n++){
   String tenant=n==0?"TENANT-A":"TENANT-B";var root=n==0?roots.get(0):Q.commercePlatforms().comment("Create tenant root").purpose("Seed isolated Order fixture").newEntity(context);
   root.updateName("Tenant "+tenant.charAt(7));root.updateTenantKey(tenant);root.auditAs(SEED).save(context);
   for(String buyer:List.of("BUYER-A","BUYER-B"))for(String number:List.of("ORD-SHARED-001","ORD-SHARED-002")){
    var o=Q.customerOrders().comment("Create tenant-owned Order").purpose("Seed isolated Order fixture").newEntity(context);o.updateCommercePlatform(root);o.updateOrderStatusToDraft();o.updateOrderNumber(number);o.updateBuyerReference(buyer);o.updateCurrencyCode("USD");o.updateTotalMinor(3850);o.updateOrderNote("Original "+tenant+" "+buyer);o.auditAs(SEED).save(context);
    for(int k=0;k<2;k++){var i=Q.orderItems().comment("Create owned Order line").purpose("Seed isolated Order fixture").newEntity(context);i.updateCustomerOrder(o);String sku=k==0?"SKU-NOTEBOOK":"SKU-PEN";i.updateSkuCode(sku);i.updateProductName(sku);i.updateQuantity(k==0?2:3);i.updateUnitPriceMinor(k==0?1250:450);i.updateLineTotalMinor(k==0?2500:1350);i.auditAs(SEED).save(context);}
   }
  }
 }
 @SuppressWarnings("unchecked") public static void run(String phase,UserContext context)throws Exception{
  context.putAttribute(io.teaql.core.IdSetStore.class.getName(),new io.teaql.core.sql.portable.InMemoryIdSetStore());
  if(phase.equals("seed"))seed(context);
  else if(phase.equals("request")){var r=JSON.readValue(Files.readString(Path.of(System.getenv("ORDER_REQUEST"))),Map.class);System.out.println("ORDER_ISOLATION_BEGIN");System.out.println("ORDER_ISOLATION_RESULT "+JSON.writeValueAsString(handle(context,System.getenv().getOrDefault("ORDER_SESSION",""),r)));}
  else if(phase.equals("cache")){System.out.println("ORDER_ISOLATION_BEGIN");var pages=new ArrayList<Object>();for(String token:List.of("a","b","c","a"))pages.add(handle(context,token,obj("op","retained","limit",1)));System.out.println("ORDER_ISOLATION_RESULT "+JSON.writeValueAsString(obj("pages",pages)));}
  else if(!phase.equals("bootstrap"))throw new IllegalArgumentException("Unknown phase");
  System.out.println("ORDER_OK phase="+phase);
 }
}
