use order_workflow_service_core::{service_runtime_from_env, AuditedSave, CustomerOrder, OrderItem, TeaqlRuntime, E, Q};
use order_workflow_service_core::teaql_core::Entity;
use serde_json::{json, Value as Json};
use std::panic::{catch_unwind, AssertUnwindSafe};

type Failure = Box<dyn std::error::Error>;
const SEED: &str = "Seed the Order workflow fixture";
const EDIT: &str = "Edit draft Order quantity and totals atomically";
fn report(name: &str, value: Json) { println!("ORDER_CASE {}",json!({"case":name,"value":value})); }
fn missing<T>(expression: impl FnOnce() -> T) -> Json {
    match catch_unwind(AssertUnwindSafe(expression)) {
        Ok(_) => panic!("NotLoaded expression unexpectedly succeeded"),
        Err(error) => {
            let message = error.downcast_ref::<String>().cloned()
                .or_else(||error.downcast_ref::<&str>().map(|s|s.to_string())).unwrap_or_else(||"Unknown panic payload".into());
            json!({"type":"panic","message":message})
        }
    }
}
async fn graph(context: &impl TeaqlRuntime) -> Result<Json,Failure> {
    let orders = Q::customer_orders().order_by_order_number_asc().order_by_id_asc()
        .select_order_item_list_with(Q::order_items().order_by_sku_code_asc().order_by_id_asc().limit(101))
        .limit(10).comment("Read bounded orders with full item graphs").purpose("Verify persisted Order workflow results")
        .execute_for_list(context).await?;
    let mut result=Vec::new();
    for order in &orders.data {
        let handle=order.order_item_list(); let items=handle.value().ok_or("Missing loaded items")?;
        let children:Vec<Json>=items.data.iter().map(|item|json!({
            "sku":E::order_item(item).get_sku_code().eval(),"productName":E::order_item(item).get_product_name().eval(),
            "quantity":E::order_item(item).get_quantity().eval(),"unitPriceMinor":E::order_item(item).get_unit_price_minor().eval(),
            "lineTotalMinor":E::order_item(item).get_line_total_minor().eval(),"version":E::order_item(item).get_version().eval()
        })).collect();
        result.push(json!({"orderNumber":E::customer_order(order).get_order_number().eval(),
            "totalMinor":E::customer_order(order).get_total_minor().eval(),"note":E::customer_order(order).get_order_note().eval(),
            "version":E::customer_order(order).get_version().eval(),"items":children}));
    }
    Ok(json!(result))
}
async fn prepare_edit(context: &impl TeaqlRuntime, quantity:f64, rollback:bool) -> Result<(CustomerOrder,OrderItem),Failure> {
    if !quantity.is_finite() || quantity.fract()!=0.0 || !(1.0..=100.0).contains(&quantity) {
        return Err("Quantity must be an integer in [1, 100]".into());
    }
    let quantity=quantity as i64;
    let mut orders=Q::customer_orders().with_order_number_is("ORD-2026-1001").limit(2)
        .comment("Load full draft order state").purpose("Validate and edit one draft order").execute_for_list(context).await?;
    assert_eq!(orders.data.len(),1); let mut order=orders.data.remove(0);
    if E::customer_order(&order).get_order_status_id().eval()!=Some(1001) {return Err("Only DRAFT orders can be edited".into())}
    assert_eq!(E::customer_order(&order).get_currency_code().eval().as_deref(),Some("USD"));
    let id=E::customer_order(&order).get_id().eval().ok_or("Missing order ID")?;
    let children=Q::order_items().with_customer_order_matching(Q::customer_orders().with_id_is(id).limit(2))
        .order_by_sku_code_asc().order_by_id_asc().limit(101)
        .comment("Load complete bounded order items").purpose("Compute the full order total").execute_for_list(context).await?;
    assert!(children.data.len()<=100,"Order item limit exceeded");
    let mut changed=None; let mut total=0_i64;
    for item in &children.data {
        let price=E::order_item(item).get_unit_price_minor().eval().ok_or("Missing price")?;
        let units=E::order_item(item).get_quantity().eval().ok_or("Missing quantity")?;
        assert!((0..=100000).contains(&price) && (1..=100).contains(&units));
        assert_eq!(E::order_item(item).get_line_total_minor().eval(),price.checked_mul(units));
        let selected=E::order_item(item).get_sku_code().eval().as_deref()==Some("SKU-NOTEBOOK");
        if selected { assert!(changed.is_none(),"Duplicate target SKU"); changed=Some(item.clone()); }
        total=total.checked_add(price.checked_mul(if selected {quantity} else {units}).ok_or("Money overflow")?).ok_or("Total overflow")?;
    }
    assert!(total<=1000000000); let mut changed=changed.ok_or("Missing target item")?;
    if rollback {
        let mut winner=Q::order_items().with_id_is(E::order_item(&changed).get_id().eval().ok_or("Missing item ID")?).limit(2)
            .comment("Load independent item revision").purpose("Probe atomic rollback on stale child").execute_for_one(context).await?.ok_or("Missing winner")?;
        winner.update_product_name("Notebook (concurrent winner)");
        winner.audit_as("Advance Order item before stale graph probe").save(context).await?;
    }
    changed.update_quantity(quantity);
    changed.update_line_total_minor(quantity.checked_mul(E::order_item(&changed).get_unit_price_minor().eval().ok_or("Missing price")?).ok_or("Money overflow")?);
    order.update_total_minor(total);
    Ok((order,changed))
}

async fn complete_read(context: &impl TeaqlRuntime) -> Result<Json,Failure> {
    let orders=Q::customer_orders().order_by_order_number_asc().order_by_id_asc().limit(10)
        .comment("Read authoritative Order states").purpose("Verify transition persistence after restart").execute_for_list(context).await?;
    let deleted=Q::order_items().deleted_rows_only().with_sku_code_is("SKU-PEN").limit(10)
        .comment("Read retained deleted Order lines").purpose("Verify explicit soft deletion after restart").execute_for_list(context).await?;
    let states:Vec<Json>=orders.data.iter().map(|o|json!({"orderNumber":E::customer_order(o).get_order_number().eval(),"statusId":E::customer_order(o).get_order_status_id().eval(),"version":E::customer_order(o).get_version().eval()})).collect();
    let tombstones:Vec<Json>=deleted.data.iter().map(|i|json!({"sku":E::order_item(i).get_sku_code().eval(),"version":E::order_item(i).get_version().eval()})).collect();
    Ok(json!({"graph":graph(context).await?,"states":states,"deleted":tombstones}))
}
async fn omit_preview(context: &impl TeaqlRuntime) -> Result<(),Failure> {
    let mut rows=Q::customer_orders().with_order_number_is("ORD-2026-1001")
        .select_order_item_list_with(Q::order_items().with_sku_code_is("SKU-NOTEBOOK").limit(2)).limit(2)
        .comment("Load complete scalars with a filtered item preview").purpose("Prove omitted items are not deletion commands").execute_for_list(context).await?;
    assert_eq!(rows.data.len(),1);let mut order=rows.data.remove(0);assert_eq!(order.order_item_list().value().ok_or("Missing preview")?.data.len(),1);
    order.update_order_note("Edited through an item preview");order.audit_as("Edit Order note without replacing its item collection").save(context).await?;Ok(())
}
async fn prepare_removal(context: &impl TeaqlRuntime,rollback:bool) -> Result<(CustomerOrder,OrderItem),Failure> {
    let mut rows=Q::customer_orders().with_order_number_is("ORD-2026-1001")
        .select_order_item_list_with(Q::order_items().order_by_sku_code_asc().order_by_id_asc().limit(101)).limit(2)
        .comment("Load complete Order for explicit line removal").purpose("Recompute total from all retained items").execute_for_list(context).await?;
    assert_eq!(rows.data.len(),1);let mut order=rows.data.remove(0);
    if E::customer_order(&order).get_order_status_id().eval()!=Some(1001) {return Err("Only DRAFT orders can be edited".into())}
    let mut selected=None;let mut total=0_i64;
    {let handle=order.order_item_list();let items=handle.value().ok_or("Missing full items")?;assert!((2..=100).contains(&items.data.len()));
    for item in &items.data {
        let price=E::order_item(item).get_unit_price_minor().eval().ok_or("Missing price")?;let units=E::order_item(item).get_quantity().eval().ok_or("Missing units")?;
        assert!((0..=100000).contains(&price) && (1..=100).contains(&units));let line=price.checked_mul(units).ok_or("Money overflow")?;assert_eq!(E::order_item(item).get_line_total_minor().eval(),Some(line));
        if E::order_item(item).get_sku_code().eval().as_deref()==Some("SKU-PEN") {assert!(selected.is_none());selected=Some(item.clone());} else {total=total.checked_add(line).ok_or("Total overflow")?;}
    }}assert!(total<=1000000000);let mut target=selected.ok_or("Missing removal target")?;
    if rollback {
        let mut winner=Q::order_items().with_id_is(E::order_item(&target).get_id().eval().ok_or("Missing ID")?).limit(2)
            .comment("Load independent deletion competitor").purpose("Test rollback when explicit deletion is stale").execute_for_one(context).await?.ok_or("Missing winner")?;
        winner.update_product_name("Pen (concurrent winner)");winner.audit_as("Advance Order item before stale deletion probe").save(context).await?;
    }
    target.mark_for_deletion();order.update_total_minor(total);Ok((order,target))
}
async fn transition(context: &impl TeaqlRuntime) -> Result<Json,Failure> {
    let target=std::env::var("ORDER_TARGET")?;let next=std::env::var("ORDER_NEXT_STATUS")?.parse::<u64>()?;
    let mut rows=Q::customer_orders().with_order_number_is(target.as_str()).limit(2)
        .comment("Load full Order before state transition").purpose("Apply the Order lifecycle policy with original version").execute_for_list(context).await?;
    assert_eq!(rows.data.len(),1);let mut order=rows.data.remove(0);let current=E::customer_order(&order).get_order_status_id().eval().ok_or("Missing state")?;
    let mut result=json!({"target":target,"from":current,"to":next,"observedVersion":E::customer_order(&order).get_version().eval()});
    if ![(1001,1002),(1001,1003),(1002,1003)].contains(&(current,next)) {result["outcome"]=json!("rejected");result["reason"]=json!("Transition not allowed");return Ok(result)}
    if next==1002 {order.update_order_status_to_confirmed();} else {order.update_order_status_to_cancelled();}
    order.audit_as("Apply an allowed Order status transition").save(context).await?;result["outcome"]=json!("committed");result["reason"]=json!("");Ok(result)
}

async fn worker(context: &impl TeaqlRuntime) -> Result<(),Failure> {
    let name=std::env::var("ORDER_WORKER")?;let target=std::env::var("ORDER_TARGET")?;let note=std::env::var("ORDER_NOTE")?;
    let mut rows=Q::customer_orders().with_order_number_is(target.as_str()).limit(2)
        .comment("Load complete Order before write barrier").purpose("Retain original version for concurrent note update").execute_for_list(context).await?;
    assert_eq!(rows.data.len(),1);let mut order=rows.data.remove(0);
    let mut result=json!({"worker":name,"target":target,"note":note,"pid":std::process::id(),
        "observedVersion":E::customer_order(&order).get_version().eval(),"observedNote":E::customer_order(&order).get_order_note().eval()});
    let barrier=std::path::PathBuf::from(std::env::var("ORDER_BARRIER")?);
    let temporary=barrier.join(format!("{name}.tmp"));std::fs::write(&temporary,serde_json::to_vec(&result)?)?;
    std::fs::rename(temporary,barrier.join(format!("{name}.ready")))?;
    let release=barrier.join(std::env::var("ORDER_RELEASE")?);let start=std::time::Instant::now();
    while !release.exists() { if start.elapsed().as_secs()>=45 {return Err("Worker barrier timeout".into())};tokio::time::sleep(std::time::Duration::from_millis(10)).await; }
    order.update_order_note(note.as_str());
    let (outcome,reason)=match order.audit_as("Revise Order note with optimistic version").save(context).await {
        Ok(_) => ("committed",String::new()), Err(error) => ("conflict",error.to_string())
    };
    result["outcome"]=json!(outcome);result["conflictReason"]=json!(reason);println!("ORDER_WORKER {result}");Ok(())
}

fn page_rows(orders:&[CustomerOrder],preview:bool)->Vec<Json> {
    orders.iter().map(|o|{
        let mut row=json!({"id":E::customer_order(o).get_id().eval(),"orderNumber":E::customer_order(o).get_order_number().eval(),"buyer":E::customer_order(o).get_buyer_reference().eval(),"totalMinor":E::customer_order(o).get_total_minor().eval(),"version":E::customer_order(o).get_version().eval()});
        if preview {
            let handle=o.order_item_list();let items=handle.value().expect("Missing item preview");
            row["items"]=json!(items.data.iter().map(|i|json!({"id":E::order_item(i).get_id().eval(),"sku":E::order_item(i).get_sku_code().eval(),"lineTotalMinor":E::order_item(i).get_line_total_minor().eval(),"version":E::order_item(i).get_version().eval()})).collect::<Vec<_>>());
        }
        row
    }).collect()
}
async fn bounded_page(context:&impl TeaqlRuntime)->Result<Json,Failure> {
    let offset:i64=std::env::var("ORDER_PAGE_OFFSET")?.parse()?;let limit:i64=std::env::var("ORDER_PAGE_LIMIT")?.parse()?;let buyer=std::env::var("ORDER_PAGE_BUYER")?;
    println!("ORDER_PAGES_BEGIN");
    if offset<0||!(1..=3).contains(&limit) {return Ok(json!({"rejected":true,"reason":"Page bounds must be offset >= 0 and limit in [1, 3]"}))}
    let page=Q::customer_orders().with_buyer_reference_is(buyer.as_str()).order_by_total_minor_asc().order_by_id_asc()
        .select_order_item_list_with(Q::order_items().order_by_sku_code_asc().order_by_id_asc().limit(1)).offset(offset as u64,limit as u64).count()
        .comment("Read bounded Order pages").purpose("Compare filtered totals and per-order item previews").execute_for_list(context).await?;
    Ok(json!({"offset":offset,"limit":limit,"buyer":buyer,"rows":page_rows(&page.data,true),"total":page.total_count.ok_or("Missing exact total")?}))
}

#[derive(Default)]
struct ObservedIds { delegate:teaql_runtime::InMemoryIdSetStore, events:std::sync::Mutex<Vec<Json>>, last_key:std::sync::Mutex<String> }
#[async_trait::async_trait]
impl teaql_runtime::IdSetStore for ObservedIds {
    async fn get(&self,key:&str)->Result<Option<teaql_runtime::RetainedIdSet>,String>{
        *self.last_key.lock().unwrap()=key.to_owned();let value=self.delegate.get(key).await?;
        self.events.lock().unwrap().push(json!({"op":"get","key":key,"hit":value.is_some()}));Ok(value)
    }
    async fn put(&self,value:teaql_runtime::RetainedIdSet)->Result<(),String>{
        let event=json!({"op":"put","key":value.query_key,"ids":value.ids.as_ref()});self.delegate.put(value).await?;self.events.lock().unwrap().push(event);Ok(())
    }
    async fn invalidate(&self,key:&str)->Result<(),String>{self.delegate.invalidate(key).await?;self.events.lock().unwrap().push(json!({"op":"invalidate","key":key}));Ok(())}
}
async fn retained_pages(context:&mut teaql_runtime::UserContext)->Result<Json,Failure>{
    use teaql_runtime::IdSetStore;
    let mode=std::env::var("ORDER_RETAINED_MODE")?;let store=std::sync::Arc::new(ObservedIds::default());context.set_id_set_store(store.clone());
    let offsets=match mode.as_str(){"jumps"=>vec![6,0,3,9,0],"empty"|"expiry"=>vec![0,3],"overflow"=>vec![3,0],"isolation"=>vec![0,0,3],"invalidate"=>vec![0,3,6],_=>return Err("Unknown retained mode".into())};
    let mut pages=Vec::new();println!("ORDER_INSIGHTS_BEGIN");
    for (index,offset) in offsets.into_iter().enumerate(){
        if mode=="expiry"&&index==1{let start=std::time::Instant::now();std::thread::sleep(std::time::Duration::from_millis(1300));store.events.lock().unwrap().push(json!({"op":"wait","elapsedMs":start.elapsed().as_millis()}));}
        if mode=="invalidate"&&index==2{let key=store.last_key.lock().unwrap().clone();assert!(!key.is_empty());store.invalidate(&key).await?;}
        let buyer=if mode=="empty"{"BUYER-MISSING"}else if mode=="isolation"&&index==1{"BUYER-CONTROL"}else{"BUYER-EXPORT"};println!("ORDER_RETAINED_PAGE {index}");
        let page=Q::customer_orders().with_buyer_reference_is(buyer).with_currency_code_is("USD").order_by_total_minor_asc().order_by_id_asc()
            .offset(offset,3).optimize_pagination_with_id_set_config(format!("order-retained-{mode}"),if mode=="expiry"{1}else{300},if mode=="overflow"{4}else{20}).count()
            .comment("Read retained Order IDs").purpose("Verify random jumps and retained-set lifecycle").execute_for_list(context).await?;
        pages.push(json!({"offset":offset,"buyer":buyer,"currency":"USD","rows":page_rows(&page.data,false),"total":page.total_count.ok_or("Missing total")?,
            "plan":context.id_set_plan().ok_or("Missing plan")?,"observedCount":context.id_set_count().ok_or("Missing retained count")?}));
    }
    let events=store.events.lock().unwrap().clone();Ok(json!({"mode":mode,"pages":pages,"events":events}))
}
fn aggregate_number(row:&order_workflow_service_core::teaql_core::CompactRow,key:&str)->f64{row.get(key).and_then(|v|v.try_f64()).expect("Missing aggregate value")}
async fn order_summary(context:&impl TeaqlRuntime)->Result<Json,Failure>{
    let buyer=std::env::var("ORDER_SUMMARY_BUYER")?;let currency=std::env::var("ORDER_SUMMARY_CURRENCY")?;let minimum=std::env::var("ORDER_SUMMARY_MINIMUM")?.parse::<i64>()?;println!("ORDER_INSIGHTS_BEGIN");
    let groups=Q::customer_orders().with_buyer_reference_is(buyer.as_str()).with_currency_code_is(currency.as_str()).with_total_minor_greater_than_or_equal_to(minimum)
        .group_by_order_status_as("statusId").count_as("count").sum_total_minor_as("totalMinor").limit(4)
        .comment("Summarize filtered Order amounts by status").purpose("Compute same-currency Order summaries in the provider").execute_for_rows(context).await?;
    let summary=Q::customer_orders().with_buyer_reference_is(buyer.as_str()).with_currency_code_is(currency.as_str()).with_total_minor_greater_than_or_equal_to(minimum)
        .count_as("count").sum_total_minor_as("totalMinor").limit(1)
        .comment("Summarize the complete filtered Order set").purpose("Compare exact counts and money independent of page size").execute_for_rows(context).await?;
    let mut sets=Vec::new();let mut rows=Vec::new();let mut total=None;
    for all in [true,false]{
        let page=Q::customer_orders().with_buyer_reference_is(buyer.as_str()).with_currency_code_is(currency.as_str()).with_total_minor_greater_than_or_equal_to(minimum)
            .facet_by_order_status_as_with_options("statuses",Q::order_statuses_minimal().select_code().count_customer_orders_as("count").limit(4),all)
            .select_order_item_list_with(Q::order_items().order_by_sku_code_asc().order_by_id_asc().limit(1)).order_by_id_asc().limit(3).count()
            .comment("Read Order status buckets and bounded item previews").purpose("Keep rows facets and counts on the same filtered set").execute_for_list(context).await?;
        sets.push(Json::Object(page.facet("statuses").ok_or("Missing facets")?.data.iter().map(|r|(r.get("code").and_then(|v|v.try_text()).expect("Missing status code").to_string(),json!(aggregate_number(r,"count")))).collect()));
        if all{rows=page_rows(&page.data,true);total=page.total_count;}
    }
    Ok(json!({"buyer":buyer,"currency":currency,"minimum":minimum,"groups":groups.data.iter().map(|r|json!({"statusId":aggregate_number(r,"statusId"),"count":aggregate_number(r,"count"),"totalMinor":aggregate_number(r,"totalMinor")})).collect::<Vec<_>>(),
        "summary":summary.data.iter().map(|r|json!({"count":aggregate_number(r,"count"),"totalMinor":r.get("totalMinor").and_then(|v|v.try_f64())})).collect::<Vec<_>>(),"allBuckets":sets[0],"matchedBuckets":sets[1],"rows":rows,"total":total.ok_or("Missing total")?}))
}

#[tokio::main]
async fn main() -> Result<(),Failure> {
    let phase=std::env::args().nth(1).ok_or("Expected phase")?;
    let mut context=service_runtime_from_env().await?; if phase!="worker" {context.ensure_schema().await?;}
    // The same edit operation is exercised by valid and rejected-quantity cases.
    macro_rules! edit {
        ($quantity:expr,$rollback:expr) => {{
            async {
                let (order,item)=prepare_edit(&context,$quantity,$rollback).await?;
                println!("ORDER_GRAPH_ATTEMPT");
                context.execute_in_transaction::<order_workflow_service_core::ServiceRuntimeExecutor,_,_>(|transaction|Box::pin(async move {
                    transaction.save_audited(order.audit_as(EDIT)).await?;
                    transaction.save_audited(item.audit_as(EDIT)).await?;
                    Ok(())
                })).await?;
                Ok::<(),Failure>(())
            }.await
        }};
    }
    match phase.as_str() {
        "insights-retained"=>report(&phase,retained_pages(&mut context).await?),
        "insights-summary"=>report(&phase,order_summary(&context).await?),
        "pages-bounded"=>report(&phase,bounded_page(&context).await?),
        "pages-export"=>{
            let mode=std::env::var("ORDER_EXPORT_MODE")?;let complete=mode=="asc"||mode=="desc";
            assert!(["asc","desc","miss","composite","predicate"].contains(&mode.as_str()));
            let mut pages=Vec::new();let(mut fallback,mut seek)=(0,0);let mut ended=false;println!("ORDER_PAGES_BEGIN");
            for index in 0..(if complete {10} else {2}) {
                let offset=(index+if mode=="miss" {1} else {0})*3;let buyer=if mode=="predicate"&&index==1 {"BUYER-CONTROL"} else {"BUYER-EXPORT"};
                let query=Q::customer_orders().with_buyer_reference_is(buyer);
                let query=if mode=="composite" {query.order_by_total_minor_asc().order_by_id_asc()} else if mode=="desc" {query.order_by_id_desc()} else {query.order_by_id_asc()};
                println!("ORDER_EXPORT_PAGE {index}");
                let page=query.offset(offset,3).optimize_for_continuous_page_fetch_with(format!("order-export-{mode}"),300).count()
                    .comment("Export Order pages").purpose("Export complete bounded Order identities through one trusted context").execute_for_list(&context).await?;
                let plan=context.continuous_page_plan().ok_or("Missing native cursor observation")?;
                if plan=="CURSOR_SEEK" {seek+=1} else if plan.starts_with("OFFSET_FALLBACK:") {fallback+=1}
                pages.push(json!({"offset":offset,"buyer":buyer,"rows":page_rows(&page.data,false),"total":page.total_count.ok_or("Missing exact total")?,"plan":plan}));
                if complete&&page.data.is_empty() {ended=true;break;}
            }
            assert!(!complete||ended,"Export page budget exhausted");report(&phase,json!({"mode":mode,"pages":pages,"fallbackCount":fallback,"seekCount":seek}));
        },
        "complete-read" => report(&phase,complete_read(&context).await?),
        "omission-probe" => {omit_preview(&context).await?;report(&phase,json!({"previewCount":1}));},
        "remove-line"|"remove-conflict" => {
            let (order,item)=prepare_removal(&context,phase=="remove-conflict").await?;
            println!("ORDER_REMOVAL_ATTEMPT");
            let result=context.execute_in_transaction::<order_workflow_service_core::ServiceRuntimeExecutor,_,_>(|transaction|Box::pin(async move {
                transaction.save_audited(order.audit_as("Remove Order line and recompute total atomically")).await?;
                transaction.save_audited(item.audit_as("Remove Order line and recompute total atomically")).await?;Ok(())
            })).await;
            if phase=="remove-conflict" {let error=result.expect_err("Stale deletion accepted");report(&phase,json!({"rejected":true,"reason":error.to_string()}));}
            else {result?;report(&phase,json!({"removed":"SKU-PEN"}));}
        },
        "transition" => report(&phase,transition(&context).await?),
        "guard-edit" => {let error=edit!(3.0,false).expect_err("Non-DRAFT edit accepted");assert_eq!(error.to_string(),"Only DRAFT orders can be edited");report(&phase,json!({"rejected":true,"reason":error.to_string()}));},

        "worker" => worker(&context).await?,
        "bootstrap" => {},
        "seed" => {
            let fixture:Json=serde_json::from_str(&std::fs::read_to_string(std::env::var("ORDER_FIXTURE")?)?)?;
            for input in fixture["orders"].as_array().ok_or("Missing orders")? {
                let mut order=Q::customer_orders().comment("Create fixture order").purpose("Seed Order workflow").new_entity(&context);
                order.update_commerce_platform_id(1);match input["order_status"].as_str().ok_or("Missing fixture status")?{"DRAFT"=>{order.update_order_status_to_draft();},"CONFIRMED"=>{order.update_order_status_to_confirmed();},"CANCELLED"=>{order.update_order_status_to_cancelled();},_=>return Err("Unknown fixture status".into())};
                order.update_order_number(input["order_number"].as_str().unwrap()); order.update_buyer_reference(input["buyer_reference"].as_str().unwrap());
                order.update_currency_code(input["currency_code"].as_str().unwrap()); order.update_total_minor(input["total_minor"].as_i64().unwrap());
                order.update_order_note(input["order_note"].as_str().map(order_workflow_service_core::teaql_core::Value::from).unwrap_or(order_workflow_service_core::teaql_core::Value::Null));
                let saved=order.audit_as(SEED).save(&context).await?;
                let id=E::customer_order(&saved).get_id().eval().ok_or("Missing saved ID")?;
                for line in input["items"].as_array().unwrap() {
                    let mut item=Q::order_items().comment("Create fixture order item").purpose("Seed Order workflow").new_entity(&context);
                    item.update_customer_order_id(id); item.update_sku_code(line["sku_code"].as_str().unwrap());
                    item.update_product_name(line["product_name"].as_str().unwrap()); item.update_quantity(line["quantity"].as_i64().unwrap());
                    item.update_unit_price_minor(line["unit_price_minor"].as_i64().unwrap()); item.update_line_total_minor(line["line_total_minor"].as_i64().unwrap());
                    item.audit_as(SEED).save(&context).await?;
                }
            }
        },
        // scenario: draft-graph, restart-readback
        "p1-read"|"draft-graph"|"restart-readback" => report(&phase,graph(&context).await?),
        // scenario: note-value, note-null, note-empty
        "note-value"|"note-null"|"note-empty" => {
            let number=if phase=="note-null" {"ORD-2026-1002"} else if phase=="note-empty" {"ORD-2026-1003"} else {"ORD-2026-1001"};
            let order=Q::customer_orders_minimal().select_order_note().with_order_number_is(number).limit(2)
                .comment("Select nullable order note").purpose("Verify loaded note and null-only default").execute_for_one(&context).await?.ok_or("Missing order")?;
            report(&phase,json!({"value":E::customer_order(&order).get_order_note().eval(),
                "fallback":E::customer_order(&order).get_order_note().or_if_null(Some("No note".to_owned()))}));
        },
        // scenario: note-not-loaded
        "note-not-loaded" => {
            let order=Q::customer_orders_minimal().select_order_number().with_order_number_is("ORD-2026-1001").limit(2)
                .comment("Omit order note from projection").purpose("Expose missing-field errors").execute_for_one(&context).await?.ok_or("Missing order")?;
            report(&phase,json!({"eval":missing(||E::customer_order(&order).get_order_note().eval()),
                "fallback":missing(||E::customer_order(&order).get_order_note().or_if_null(Some("No note".to_owned())))}));
        },
        // scenario: invalid-quantity
        "invalid-quantity" => {
            let mut results=Vec::new();
            for quantity in [0.0,-1.0,1.5,101.0] {
                let error=edit!(quantity,false).expect_err("Invalid quantity accepted");
                assert!(error.to_string().starts_with("Quantity must be an integer"));
                results.push(json!({"quantity":quantity,"rejected":true,"reason":error.to_string()}));
            }
            report(&phase,json!(results));
        },
        // scenario: draft-edit
        "draft-edit" => { edit!(3.0,false)?; report(&phase,graph(&context).await?); },
        "rollback-probe" => {
            let error=edit!(3.0,true).expect_err("Stale child accepted");
            report(&phase,json!({"rejected":true,"reason":error.to_string()}));
        },
        _ => return Err("Unknown phase".into())
    }
    println!("ORDER_OK phase={phase}"); Ok(())
}
