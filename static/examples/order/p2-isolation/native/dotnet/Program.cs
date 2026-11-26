using System.Text.Json;
using Generated;
using Generated.Models;
using TeaQL.Core;
using TeaQL.Sql;
using TeaQL.Provider.Sqlite;
using Microsoft.Data.Sqlite;

const string Seed="Seed isolated tenant Order fixture",Note="Edit own tenant and buyer Order note",Item="Edit own tenant and buyer Order item label";
static string[]? Session(string token)=>token switch {"a"=>["ACTOR-A","TENANT-A","BUYER-A"],"b"=>["ACTOR-B","TENANT-A","BUYER-B"],"c"=>["ACTOR-C","TENANT-B","BUYER-A"],"d"=>["ACTOR-D","TENANT-B","BUYER-B"],"readonly"=>["ACTOR-READ","TENANT-A","BUYER-A"],_=>null};
static bool Has(JsonElement r,string k)=>r.TryGetProperty(k,out _);
static int Validate(string token,JsonElement r){
 if(Session(token)==null)throw new Denied("UNAUTHENTICATED");
 if(new[]{"tenant","buyer","actor","permissions","policy","userContext"}.Any(k=>Has(r,k)))throw new Denied("FORGED_SCOPE");
 string op=Has(r,"op")&&r.GetProperty("op").ValueKind==JsonValueKind.String?r.GetProperty("op").GetString()!:"";
 if(!new[]{"list","detail","items","summary","retained","edit-note","edit-item"}.Contains(op)||r.EnumerateObject().Any(p=>!new[]{"op","orderId","orderNumber","itemId","limit","patch"}.Contains(p.Name)))throw new Denied("INVALID_REQUEST");
 int limit=2;if(Has(r,"limit")&&(r.GetProperty("limit").ValueKind!=JsonValueKind.Number||!r.GetProperty("limit").TryGetInt32(out limit)||limit<1||limit>2))throw new Denied("INVALID_BOUNDS");
 foreach(string key in new[]{"orderId","itemId"})if(Has(r,key)&&(!r.GetProperty(key).TryGetInt64(out long id)||id<=0))throw new Denied("INVALID_REQUEST");
 if(new[]{"detail","items","edit-note","edit-item"}.Contains(op)&&!Has(r,"orderId")&&!(Has(r,"orderNumber")&&r.GetProperty("orderNumber").ValueKind==JsonValueKind.String))throw new Denied("INVALID_REQUEST");
 if(new[]{"items","edit-item"}.Contains(op)&&!Has(r,"itemId"))throw new Denied("INVALID_REQUEST");
 if(op.StartsWith("edit-")){
  if(token=="readonly")throw new Denied("FORBIDDEN_OPERATION");string field=op=="edit-note"?"orderNote":"productName";
  if(!Has(r,"patch"))throw new Denied("FORBIDDEN_FIELD");var p=r.GetProperty("patch");
  if(p.ValueKind!=JsonValueKind.Object||p.EnumerateObject().Count()!=1||!p.TryGetProperty(field,out var value)||value.ValueKind!=JsonValueKind.String||value.GetString()!.Length is <1 or >80)throw new Denied("FORBIDDEN_FIELD");
 }else if(Has(r,"patch"))throw new Denied("FORBIDDEN_FIELD");return limit;
}
static Dictionary<string,object?> Row(CustomerOrder o,bool children=true){var e=E.CustomerOrder(o);var result=new Dictionary<string,object?>{["id"]=e.Id().Eval(),["buyer"]=e.BuyerReference().Eval(),["orderNumber"]=e.OrderNumber().Eval(),["note"]=e.OrderNote().Eval(),["totalMinor"]=e.TotalMinor().Eval(),["version"]=e.Version().Eval()};if(children)result["items"]=o.OrderItemList.Select(i=>new Dictionary<string,object?>{["id"]=E.OrderItem(i).Id().Eval(),["sku"]=E.OrderItem(i).SkuCode().Eval(),["productName"]=E.OrderItem(i).ProductName().Eval(),["version"]=E.OrderItem(i).Version().Eval()}).ToArray();return result;}

static async Task<object> Handle(UserContext context,string token,JsonElement r){try{
 int limit=Validate(token,r);string op=r.GetProperty("op").GetString()!;var s=Session(token)!;string actor=s[0],tenant=s[1],buyer=s[2];
 var roots=await Q.CommercePlatforms().WithTenantKeyIs(tenant).Limit(2).Comment("Resolve tenant from trusted server session").Purpose("Bind the authorized Order scope").ExecuteForListAsync(context);
 if(roots.Count!=1)throw new Denied("INVALID_TRUSTED_SCOPE");long root=E.CommercePlatform(roots[0]).Id().Eval()??throw new Exception("Missing root ID");
 if(op=="summary"){
  var values=await Q.CustomerOrders().FilterByCommercePlatform(root).WithBuyerReferenceIs(buyer).CountAs("count").SumTotalMinorAs("amount").Limit(1).Comment("Summarize only authorized Orders").Purpose("Enforce tenant and buyer scope on aggregates").ExecuteForRowsAsync(context);
  return new {code="OK",actor,tenant,buyer,count=values.Rows[0]["count"].TryF64(),amount=values.Rows[0]["amount"].TryF64()};
 }
 var q=Q.CustomerOrders().FilterByCommercePlatform(root).WithBuyerReferenceIs(buyer).OrderByIdAscending();if(op!="retained")q=q.SelectOrderItemListWith(Q.OrderItems().OrderByIdAscending().Limit(3));
 if(Has(r,"orderId"))q=q.WithIdIs(r.GetProperty("orderId").GetInt64());if(Has(r,"orderNumber"))q=q.WithOrderNumberIs(r.GetProperty("orderNumber").GetString());
 if(op=="retained")q=q.OptimizePaginationWithIdSet("order-isolation-shared",300,20);
 var fetched=await q.Limit(limit).Comment("Load authorized Orders and bounded owned items").Purpose("Apply trusted tenant and buyer predicates before provider access").ExecuteForPageAsync(context,0,limit);var page=fetched.Rows;
 if(op is "list" or "retained"){var result=new Dictionary<string,object?>{["code"]="OK",["actor"]=actor,["tenant"]=tenant,["buyer"]=buyer,["rows"]=page.Select(o=>Row(o,op!="retained")).ToArray(),["total"]=fetched.TotalCount};if(op=="retained")result["plan"]=context.IdSetPlan;return result;}
 if(page.Count!=1)throw new Denied("NOT_FOUND");var order=page[0];var items=order.OrderItemList;if(items.Count>2)throw new Denied("ITEM_LIMIT");
 var item=items.FirstOrDefault(i=>Has(r,"itemId")&&E.OrderItem(i).Id().Eval()==r.GetProperty("itemId").GetInt64());if(op is "items" or "edit-item" && item==null)throw new Denied("NOT_FOUND");
 if(op=="edit-note"){order=await Q.CustomerOrders().FilterByCommercePlatform(root).WithBuyerReferenceIs(buyer).WithIdIs(E.CustomerOrder(order).Id().Eval()!.Value).Limit(2).Comment("Reload authorized complete Order scalars").Purpose("Save one authorized note without touching item graphs").ExecuteForOneAsync(context)??throw new Denied("NOT_FOUND");order.UpdateOrderNote(r.GetProperty("patch").GetProperty("orderNote").GetString());await order.AuditAs(Note).SaveAsync(context);return new {code="OK",changed=true};}
 if(op=="edit-item"){item!.UpdateProductName(r.GetProperty("patch").GetProperty("productName").GetString());await item.AuditAs(Item).SaveAsync(context);return new {code="OK",changed=true};}
 var value=Row(order);if(op=="items")value["items"]=((Dictionary<string,object?>[])value["items"]!).Where(i=>Convert.ToInt64(i["id"])==r.GetProperty("itemId").GetInt64()).ToArray();return new {code="OK",actor,tenant,buyer,rows=new[]{value},total=fetched.TotalCount};
 }catch(Denied e){return new {code=e.Message};}}
static async Task SeedData(UserContext context){
 var roots=await Q.CommercePlatforms().Limit(2).Comment("Read initialized tenant root").Purpose("Seed isolated Order fixture").ExecuteForListAsync(context);if(roots.Count!=1)throw new Exception("Expected initialized root");
 for(int n=0;n<2;n++){
  string tenant=n==0?"TENANT-A":"TENANT-B";var root=n==0?roots[0]:Q.CommercePlatforms().Comment("Create tenant root").Purpose("Seed isolated Order fixture").NewEntity(context);root.UpdateName("Tenant "+tenant[^1]);root.UpdateTenantKey(tenant);await root.AuditAs(Seed).SaveAsync(context);long rootId=E.CommercePlatform(root).Id().Eval()??throw new Exception("Missing root ID");
  foreach(string buyer in new[]{"BUYER-A","BUYER-B"})foreach(string number in new[]{"ORD-SHARED-001","ORD-SHARED-002"}){
   var o=Q.CustomerOrders().Comment("Create tenant-owned Order").Purpose("Seed isolated Order fixture").NewEntity(context);o.UpdateCommercePlatformId(rootId);o.UpdateOrderStatusToDraft();o.UpdateOrderNumber(number);o.UpdateBuyerReference(buyer);o.UpdateCurrencyCode("USD");o.UpdateTotalMinor(3850);o.UpdateOrderNote("Original "+tenant+" "+buyer);await o.AuditAs(Seed).SaveAsync(context);long id=E.CustomerOrder(o).Id().Eval()??throw new Exception("Missing saved ID");
   for(int k=0;k<2;k++){var i=Q.OrderItems().Comment("Create owned Order line").Purpose("Seed isolated Order fixture").NewEntity(context);i.UpdateCustomerOrderId(id);string sku=k==0?"SKU-NOTEBOOK":"SKU-PEN";i.UpdateSkuCode(sku);i.UpdateProductName(sku);i.UpdateQuantity(k==0?2:3);i.UpdateUnitPriceMinor(k==0?1250:450);i.UpdateLineTotalMinor(k==0?2500:1350);await i.AuditAs(Seed).SaveAsync(context);}
  }
 }
}
var phase=args.Single();var module=GeneratedRuntimeModule.Module;var context=module.IntoContext();
await using var connection=new SqliteConnection("Data Source="+Environment.GetEnvironmentVariable("ORDER_DATABASE"));await connection.OpenAsync();context.WithDataService(new SqlDataServiceExecutor(new SqliteDialect(),new SqliteTransport(connection),new MetadataSchemaProvider(module.Metadata.GetEntity)));
if(phase is "bootstrap" or "seed")await context.EnsureSchemaAsync();
if(phase=="seed")await SeedData(context);
else if(phase=="request"){using var request=JsonDocument.Parse(File.ReadAllText(Environment.GetEnvironmentVariable("ORDER_REQUEST")!));Console.WriteLine("ORDER_ISOLATION_BEGIN");Console.WriteLine("ORDER_ISOLATION_RESULT "+JsonSerializer.Serialize(await Handle(context,Environment.GetEnvironmentVariable("ORDER_SESSION")??"",request.RootElement)));}
else if(phase=="cache"){Console.WriteLine("ORDER_ISOLATION_BEGIN");var pages=new List<object>();using var request=JsonDocument.Parse("{\"op\":\"retained\",\"limit\":1}");foreach(string token in new[]{"a","b","c","a"})pages.Add(await Handle(context,token,request.RootElement));Console.WriteLine("ORDER_ISOLATION_RESULT "+JsonSerializer.Serialize(new {pages}));}
else if(phase!="bootstrap")throw new Exception("Unknown phase");Console.WriteLine("ORDER_OK phase="+phase);
sealed class Denied(string code):Exception(code);
