use school_management_service_core::{service_runtime_from_env, AuditedSave, Q};
use school_management_service_core::teaql_core::Entity;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let phase = std::env::args().nth(1).expect("bootstrap, create or read");
    assert!(["bootstrap", "create", "read"].contains(&phase.as_str()));
    let context = service_runtime_from_env().await?;
    context.ensure_schema().await?;

    if phase == "create" {
        let mut school = Q::schools()
            .comment("Initialize Riverside Primary School")
            .purpose("Verify School persistence").new_entity(&context);
        school.update_platform_id(1);
        school.update_school_type_to_primary();
        school.update_name("Riverside Primary School");
        school.update_address("12 River Road, Springfield");
        school.update_established_date(chrono::NaiveDate::from_ymd_opt(1995, 9, 1).unwrap());
        school.update_student_capacity(800);
        school.update_active(true);
        school.audit_as("Create the documented School fixture").save(&context).await?;
    }

    let rows = Q::schools_minimal().select_name()
        .with_name_is("Riverside Primary School").order_by_id_asc().limit(2)
        .comment("Read the persisted School fixture").purpose("Verify School persistence")
        .execute_for_list(&context).await?;
    assert_eq!(rows.data.len(), if phase == "bootstrap" { 0 } else { 1 });
    println!("SCHOOL_OK phase={phase}");
    Ok(())
}
