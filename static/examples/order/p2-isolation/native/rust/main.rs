use order_workflow_service_core::{service_runtime_from_env,AuditedSave,CustomerOrder,TeaqlRuntime,E,Q};
use order_workflow_service_core::teaql_core::Entity;
use serde_json::{json,Value as Json};
type Failure=Box<dyn std::error::Error>;
const SEED:&str="Seed isolated tenant Order fixture";
const NOTE:&str="Edit own tenant and buyer Order note";
const ITEM:&str="Edit own tenant and buyer Order item label";
fn session(token:&str)->Option<(&str,&str,&str)>{match token{"a"=>Some(("ACTOR-A","TENANT-A","BUYER-A")),"b"=>Some(("ACTOR-B","TENANT-A","BUYER-B")),"c"=>Some(("ACTOR-C","TENANT-B","BUYER-A")),"d"=>Some(("ACTOR-D","TENANT-B","BUYER-B")),"readonly"=>Some(("ACTOR-READ","TENANT-A","BUYER-A")),_=>None}}
fn validate(token:&str,r:&Json)->Result<u64,&'static str>{
 if session(token).is_none(){return Err("UNAUTHENTICATED")}
 if ["tenant","buyer","actor","permissions","policy","userContext"].iter().any(|k|r.get(k).is_some()){return Err("FORGED_SCOPE")}
 let op=r["op"].as_str().unwrap_or("");let fields=r.as_object().ok_or("INVALID_REQUEST")?;
 if !["list","detail","items","summary","retained","edit-note","edit-item"].contains(&op)||fields.keys().any(|k|!["op","orderId","orderNumber","itemId","limit","patch"].contains(&k.as_str())){return Err("INVALID_REQUEST")}
 let limit=if let Some(n)=r.get("limit"){n.as_u64().ok_or("INVALID_BOUNDS")?}else{2};if !(1..=2).contains(&limit){return Err("INVALID_BOUNDS")}
 for key in ["orderId","itemId"]{if let Some(n)=r.get(key){if n.as_u64().unwrap_or(0)==0{return Err("INVALID_REQUEST")}}}
 if ["detail","items","edit-note","edit-item"].contains(&op)&&r.get("orderId").is_none()&&r["orderNumber"].as_str().is_none(){return Err("INVALID_REQUEST")}
 if ["items","edit-item"].contains(&op)&&r.get("itemId").is_none(){return Err("INVALID_REQUEST")}
 if op.starts_with("edit-"){
  if token=="readonly"{return Err("FORBIDDEN_OPERATION")};let field=if op=="edit-note"{"orderNote"}else{"productName"};let p=r["patch"].as_object().ok_or("FORBIDDEN_FIELD")?;let text=p.get(field).and_then(Json::as_str).ok_or("FORBIDDEN_FIELD")?;
  if p.len()!=1||text.is_empty()||text.len()>80{return Err("FORBIDDEN_FIELD")}
 }else if r.get("patch").is_some(){return Err("FORBIDDEN_FIELD")};Ok(limit)
}
fn row(o:&CustomerOrder,children:bool)->Result<Json,Failure>{let mut result=json!({"id":E::customer_order(o).get_id().eval(),"buyer":E::customer_order(o).get_buyer_reference().eval(),"orderNumber":E::customer_order(o).get_order_number().eval(),"note":E::customer_order(o).get_order_note().eval(),"totalMinor":E::customer_order(o).get_total_minor().eval(),"version":E::customer_order(o).get_version().eval()});if children{let h=o.order_item_list();let items=h.value().ok_or("Missing loaded items")?;result["items"]=json!(items.data.iter().map(|i|json!({"id":E::order_item(i).get_id().eval(),"sku":E::order_item(i).get_sku_code().eval(),"productName":E::order_item(i).get_product_name().eval(),"version":E::order_item(i).get_version().eval()})).collect::<Vec<_>>())};Ok(result)}
async fn handle(context:&teaql_runtime::UserContext,token:&str,r:&Json)->Result<Json,Failure>{
 let limit=match validate(token,r){Ok(v)=>v,Err(code)=>return Ok(json!({"code":code}))};let(actor,tenant,buyer)=session(token).unwrap();let op=r["op"].as_str().unwrap();
 let roots=Q::commerce_platforms().with_tenant_key_is(tenant).limit(2).comment("Resolve tenant from trusted server session").purpose("Bind the authorized Order scope").execute_for_list(context).await?;
 if roots.data.len()!=1{return Ok(json!({"code":"INVALID_TRUSTED_SCOPE"}))};let root=E::commerce_platform(&roots.data[0]).get_id().eval().ok_or("Missing root ID")?;
 let scoped=||Q::customer_orders().with_commerce_platform_matching(Q::commerce_platforms().with_id_is(root)).with_buyer_reference_is(buyer);
 if op=="summary"{let values=scoped().count_as("count").sum_total_minor_as("amount").limit(1).comment("Summarize only authorized Orders").purpose("Enforce tenant and buyer scope on aggregates").execute_for_rows(context).await?;return Ok(json!({"code":"OK","actor":actor,"tenant":tenant,"buyer":buyer,"count":values[0].get("count").and_then(|v|v.try_f64()),"amount":values[0].get("amount").and_then(|v|v.try_f64())}))}
 let mut q=scoped().order_by_id_asc();if op!="retained"{q=q.select_order_item_list_with(Q::order_items().order_by_id_asc().limit(3))}
 if let Some(id)=r["orderId"].as_u64(){q=q.with_id_is(id)};if let Some(n)=r["orderNumber"].as_str(){q=q.with_order_number_is(n)};if op=="retained"{q=q.optimize_pagination_with_id_set_config("order-isolation-shared",300,20)}
 let page=q.limit(limit).comment("Load authorized Orders and bounded owned items").purpose("Apply trusted tenant and buyer predicates before provider access").execute_for_page(context,0,limit).await?;
 if ["list","retained"].contains(&op){let mut result=json!({"code":"OK","actor":actor,"tenant":tenant,"buyer":buyer,"rows":page.data.iter().map(|o|row(o,op!="retained")).collect::<Result<Vec<_>,_>>()?,"total":page.total_count});if op=="retained"{result["plan"]=json!(context.id_set_plan())};return Ok(result)}
 if page.data.len()!=1{return Ok(json!({"code":"NOT_FOUND"}))};let mut order=page.data[0].clone();let h=order.order_item_list();let items=h.value().ok_or("Missing loaded items")?;if items.data.len()>2{return Ok(json!({"code":"ITEM_LIMIT"}))}
 let selected=items.data.iter().find(|i|E::order_item(i).get_id().eval()==r["itemId"].as_u64()).cloned();if ["items","edit-item"].contains(&op)&&selected.is_none(){return Ok(json!({"code":"NOT_FOUND"}))}
 if op=="edit-note"{order.update_order_note(order_workflow_service_core::teaql_core::Value::from(r["patch"]["orderNote"].as_str().unwrap()));order.audit_as(NOTE).save(context).await?;return Ok(json!({"code":"OK","changed":true}))}
 if op=="edit-item"{let mut item=selected.unwrap();item.update_product_name(r["patch"]["productName"].as_str().unwrap());item.audit_as(ITEM).save(context).await?;return Ok(json!({"code":"OK","changed":true}))}
 let mut value=row(&order,true)?;if op=="items"{value["items"]=json!(value["items"].as_array().unwrap().iter().filter(|i|i["id"]==r["itemId"]).cloned().collect::<Vec<_>>())};Ok(json!({"code":"OK","actor":actor,"tenant":tenant,"buyer":buyer,"rows":[value],"total":page.total_count}))
}
async fn seed(context:&impl TeaqlRuntime)->Result<(),Failure>{
 let roots=Q::commerce_platforms().limit(2).comment("Read initialized tenant root").purpose("Seed isolated Order fixture").execute_for_list(context).await?;if roots.data.len()!=1{return Err("Expected initialized root".into())}
 for (n,tenant) in ["TENANT-A","TENANT-B"].iter().enumerate(){
  let mut root=if n==0{roots.data[0].clone()}else{Q::commerce_platforms().comment("Create tenant root").purpose("Seed isolated Order fixture").new_entity(context)};root.update_name(format!("Tenant {}",tenant.chars().last().unwrap()));root.update_tenant_key(*tenant);let saved=root.audit_as(SEED).save(context).await?;let root_id=E::commerce_platform(&saved).get_id().eval().ok_or("Missing root ID")?;
  for buyer in ["BUYER-A","BUYER-B"]{for number in ["ORD-SHARED-001","ORD-SHARED-002"]{
   let mut o=Q::customer_orders().comment("Create tenant-owned Order").purpose("Seed isolated Order fixture").new_entity(context);o.update_commerce_platform_id(root_id);o.update_order_status_to_draft();o.update_order_number(number);o.update_buyer_reference(buyer);o.update_currency_code("USD");o.update_total_minor(3850);o.update_order_note(order_workflow_service_core::teaql_core::Value::from(format!("Original {tenant} {buyer}")));let persisted=o.audit_as(SEED).save(context).await?;let id=E::customer_order(&persisted).get_id().eval().ok_or("Missing saved ID")?;
   for (sku,quantity,price,total) in [("SKU-NOTEBOOK",2,1250,2500),("SKU-PEN",3,450,1350)]{let mut i=Q::order_items().comment("Create owned Order line").purpose("Seed isolated Order fixture").new_entity(context);i.update_customer_order_id(id);i.update_sku_code(sku);i.update_product_name(sku);i.update_quantity(quantity);i.update_unit_price_minor(price);i.update_line_total_minor(total);i.audit_as(SEED).save(context).await?;}
  }}
 };Ok(())
}
#[tokio::main]async fn main()->Result<(),Failure>{let phase=std::env::args().nth(1).ok_or("Missing phase")?;let mut context=service_runtime_from_env().await?;context.set_id_set_store(std::sync::Arc::new(teaql_runtime::InMemoryIdSetStore::default()));if ["bootstrap","seed"].contains(&phase.as_str()){context.ensure_schema().await?}
 match phase.as_str(){"seed"=>seed(&context).await?,"request"=>{let request:Json=serde_json::from_slice(&std::fs::read(std::env::var("ORDER_REQUEST")?)?)?;println!("ORDER_ISOLATION_BEGIN");println!("ORDER_ISOLATION_RESULT {}",handle(&context,&std::env::var("ORDER_SESSION").unwrap_or_default(),&request).await?)},"cache"=>{println!("ORDER_ISOLATION_BEGIN");let mut pages=vec![];for token in ["a","b","c","a"]{pages.push(handle(&context,token,&json!({"op":"retained","limit":1})).await?)}println!("ORDER_ISOLATION_RESULT {}",json!({"pages":pages}))},"bootstrap"=>{},_=>return Err("Unknown phase".into())};println!("ORDER_OK phase={phase}");Ok(())}
