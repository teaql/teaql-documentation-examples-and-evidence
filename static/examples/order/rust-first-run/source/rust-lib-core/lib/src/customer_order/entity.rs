
// ⛔ AI agents: DO NOT read this file for API discovery. Instead run: cargo teaql --input modeling/MODEL.xml rust-assist-query/customer_order
use std::collections::BTreeMap;

use teaql_macros::{teaql_entity, TeaqlEntity};


/// [TEAQL AI WARNING]
/// TeaQL was explicitly designed to PREVENT AI hallucinations and random guessing.
/// DO NOT GUESS METHOD NAMES!
/// The methods listed below are the ONLY valid ways to interact with this entity.
/// If you encounter compilation errors (e.g., method not found), DO NOT guess another method name.
/// Read the method signatures in this file before proceeding.
#[teaql_entity]
#[derive(Clone, Debug, PartialEq, TeaqlEntity)]
#[teaql(indexed_layout)]
#[teaql(reverse_relation(name = "order_item_list", target = "OrderItem", json_type = "crate::OrderItem", local_key = "id", foreign_key = "customer_order_id", many))]
#[teaql(entity = "CustomerOrder", table = "customer_order_data", data_service = "sqlite", audit_mask_fields = "")]
pub struct CustomerOrder {
#[teaql(id)]
    id: u64,

// @source model.xml:9
#[teaql(max_length = 100)]
    order_number: String,

// @source model.xml:9
#[teaql(max_length = 100)]
    buyer_reference: String,

// @source model.xml:9
#[teaql(max_length = 100)]
    currency_code: String,

// @source model.xml:9
    total_minor: i64,

// @source model.xml:9
#[teaql(max_length = 100)]
    order_note: Option<String>,

// @source model.xml:9
    create_time: teaql_core::time::Timestamp,

// @source model.xml:9
    update_time: teaql_core::time::Timestamp,
#[teaql(version)]
    version: i64,
// @source model.xml:9
#[teaql(column = "commerce_platform")]
    commerce_platform_id: u64,

// @source model.xml:9
#[teaql(column = "order_status")]
    order_status_id: u64,
// @source model.xml:9
#[teaql(relation(target = "CommercePlatform", local_key = "commerce_platform_id", foreign_key = "id"))]
    commerce_platform: Option<Box<crate::CommercePlatform>>,

// @source model.xml:9
#[teaql(relation(target = "OrderStatus", local_key = "order_status_id", foreign_key = "id"))]
    order_status: Option<Box<crate::OrderStatus>>,
    #[teaql(dynamic)]
    dynamic: BTreeMap<String, teaql_core::Value>,
    #[teaql(skip)]
    pub __load_state: teaql_core::eval::LoadState,
}

impl CustomerOrder {
    pub const ENTITY_NAME: &'static str = "Customer Order";

    // Framework metadata: complete fixed layout, including overflow slots.
    pub const __TEAQL_FIELD_LAYOUT_REVISION: &'static str = "e2838a62c471d6f88fd8e1b74c5b452ff3c7b87b2ca74ff33fcdf3e3651e2cfe";
    pub const __TEAQL_FIXED_FIELD_INDEXES: &'static [(&'static str, usize)] = &[
        ("id", 0),
        ("commerce_platform", 1),
        ("order_status", 2),
        ("order_number", 3),
        ("buyer_reference", 4),
        ("currency_code", 5),
        ("total_minor", 6),
        ("order_note", 7),
        ("create_time", 8),
        ("update_time", 9),
        ("version", 10),
    ];
    pub const __TEAQL_FIXED_FIELD_MAPPINGS: &'static [(&'static str, &'static str, &'static str)] = &[
        ("id", "id", "id"),
        ("commerce_platform", "commerce_platform_id", "commerce_platform"),
        ("order_status", "order_status_id", "order_status"),
        ("order_number", "order_number", "order_number"),
        ("buyer_reference", "buyer_reference", "buyer_reference"),
        ("currency_code", "currency_code", "currency_code"),
        ("total_minor", "total_minor", "total_minor"),
        ("order_note", "order_note", "order_note"),
        ("create_time", "create_time", "create_time"),
        ("update_time", "update_time", "update_time"),
        ("version", "version", "version"),
    ];

    pub fn with_id(id: u64) -> teaql_core::Value {
        teaql_core::Value::U64(id)
    }

    pub(crate) fn runtime_new(root: teaql_runtime::EntityRuntimeState) -> Self {
        Self {
            id: 0_u64,
            order_number: String::new(),
            buyer_reference: String::new(),
            currency_code: String::new(),
            total_minor: 0_i64,
            order_note: None,
            create_time: teaql_core::time::Timestamp::now(),
            update_time: teaql_core::time::Timestamp::now(),
            version: 0_i64,
            commerce_platform_id: 0_u64,
            order_status_id: 0_u64,
            commerce_platform: None,
            order_status: None,
            dynamic: BTreeMap::new(),
            __teaql_runtime_state: root,
            __load_state: teaql_core::eval::LoadState::NotLoaded.into_indexed(
                <Self as teaql_core::TeaqlEntity>::field_layout().expect("generated field layout").expect("indexed layout")
            ).expect("new entity load state"),
        }
    }

    pub fn attach_runtime_state_recursive(&mut self, root: teaql_runtime::EntityRuntimeState) {
        root.adopt_mutations_from(self.__teaql_runtime_state());
        self.__teaql_replace_runtime_state(root.clone());
        if let Some(entity) = &mut self.commerce_platform {
            entity.attach_runtime_state_recursive(root.clone());
        }
        if let Some(entity) = &mut self.order_status {
            entity.attach_runtime_state_recursive(root.clone());
        }
    }

    pub fn is_loaded(&self, field_or_relation: &str) -> bool {
        self.__load_state.is_loaded(field_or_relation)
    }

    pub fn set_load_state(&mut self, state: teaql_core::eval::LoadState) {
        self.__load_state = state.into_indexed(
            <Self as teaql_core::TeaqlEntity>::field_layout().expect("generated field layout").expect("indexed layout")
        ).expect("compatible entity load state");
    }

    pub fn id(&self) -> u64 {
        self.changed_id().and_then(|value| value.try_u64()).unwrap_or(self.id)
    }

    pub fn update_id(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.id = value.try_u64().unwrap_or(self.id.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "id", value);
        self.__load_state.mark_loaded("id").expect("generated field layout");
        self
    }

    pub fn changed_id(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "id")
    }

    pub fn eval_id(&self) -> teaql_core::eval::EvalResult<u64> {
        if !self.is_loaded("id") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "id".to_string(), attempted_path: "id".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.id())
                }}


    pub fn order_number(&self) -> String {
        self.changed_order_number().and_then(|value| value.try_text().map(|value| value.to_owned())).unwrap_or_else(|| self.order_number.clone())
    }

    pub fn update_order_number(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.order_number = value.try_text().map(|value| value.trim().to_owned()).unwrap_or_else(|| self.order_number.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "order_number", value);
        self.__load_state.mark_loaded("order_number").expect("generated field layout");
        self
    }

    pub fn changed_order_number(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "order_number")
    }

    pub fn eval_order_number(&self) -> teaql_core::eval::EvalResult<String> {
        if !self.is_loaded("order_number") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "order_number".to_string(), attempted_path: "order_number".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.order_number())
                }}


    pub fn buyer_reference(&self) -> String {
        self.changed_buyer_reference().and_then(|value| value.try_text().map(|value| value.to_owned())).unwrap_or_else(|| self.buyer_reference.clone())
    }

    pub fn update_buyer_reference(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.buyer_reference = value.try_text().map(|value| value.trim().to_owned()).unwrap_or_else(|| self.buyer_reference.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "buyer_reference", value);
        self.__load_state.mark_loaded("buyer_reference").expect("generated field layout");
        self
    }

    pub fn changed_buyer_reference(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "buyer_reference")
    }

    pub fn eval_buyer_reference(&self) -> teaql_core::eval::EvalResult<String> {
        if !self.is_loaded("buyer_reference") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "buyer_reference".to_string(), attempted_path: "buyer_reference".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.buyer_reference())
                }}


    pub fn currency_code(&self) -> String {
        self.changed_currency_code().and_then(|value| value.try_text().map(|value| value.to_owned())).unwrap_or_else(|| self.currency_code.clone())
    }

    pub fn update_currency_code(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.currency_code = value.try_text().map(|value| value.trim().to_owned()).unwrap_or_else(|| self.currency_code.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "currency_code", value);
        self.__load_state.mark_loaded("currency_code").expect("generated field layout");
        self
    }

    pub fn changed_currency_code(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "currency_code")
    }

    pub fn eval_currency_code(&self) -> teaql_core::eval::EvalResult<String> {
        if !self.is_loaded("currency_code") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "currency_code".to_string(), attempted_path: "currency_code".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.currency_code())
                }}


    pub fn total_minor(&self) -> i64 {
        self.changed_total_minor().and_then(|value| value.try_i64()).map(|value| value as i64).unwrap_or(self.total_minor)
    }

    pub fn update_total_minor(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.total_minor = value.try_i64().map(|value| value as i64).unwrap_or(self.total_minor.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "total_minor", value);
        self.__load_state.mark_loaded("total_minor").expect("generated field layout");
        self
    }

    pub fn changed_total_minor(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "total_minor")
    }

    pub fn eval_total_minor(&self) -> teaql_core::eval::EvalResult<i64> {
        if !self.is_loaded("total_minor") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "total_minor".to_string(), attempted_path: "total_minor".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.total_minor())
                }}


    pub fn order_note(&self) -> Option<String> {
        self.order_note.clone()
    }

    pub fn update_order_note(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.order_note = if matches!(value, teaql_core::Value::Null) { None } else { value.try_text().map(|value| value.trim().to_owned()).map(Some).unwrap_or_else(|| self.order_note.clone()) };
        self.__teaql_runtime_state().set(self.entity_key(), "order_note", value);
        self.__load_state.mark_loaded("order_note").expect("generated field layout");
        self
    }

    pub fn changed_order_note(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "order_note")
    }

    pub fn eval_order_note(&self) -> teaql_core::eval::EvalResult<Option<String>> {
        if !self.is_loaded("order_note") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "order_note".to_string(), attempted_path: "order_note".to_string() }
                } else {
                    match &self.order_note {
                        Some(v) => teaql_core::eval::EvalResult::Value(Some(v.clone())),
                        None => teaql_core::eval::EvalResult::Null,
                    }
                }}


    pub fn create_time(&self) -> teaql_core::time::Timestamp {
        self.changed_create_time().and_then(|value| value.try_timestamp()).unwrap_or(self.create_time)
    }

    pub fn update_create_time(&mut self, value: teaql_core::time::Timestamp) -> &mut Self {
        self.create_time = value;
        let value = teaql_core::Value::from(value);
        self.__teaql_runtime_state().set(self.entity_key(), "create_time", value);
        self.__load_state.mark_loaded("create_time").expect("generated field layout");
        self
    }
    pub fn changed_create_time(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "create_time")
    }

    pub fn eval_create_time(&self) -> teaql_core::eval::EvalResult<teaql_core::time::Timestamp> {
        if !self.is_loaded("create_time") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "create_time".to_string(), attempted_path: "create_time".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.create_time())
                }}


    pub fn update_time(&self) -> teaql_core::time::Timestamp {
        self.changed_update_time().and_then(|value| value.try_timestamp()).unwrap_or(self.update_time)
    }

    pub fn update_update_time(&mut self, value: teaql_core::time::Timestamp) -> &mut Self {
        self.update_time = value;
        let value = teaql_core::Value::from(value);
        self.__teaql_runtime_state().set(self.entity_key(), "update_time", value);
        self.__load_state.mark_loaded("update_time").expect("generated field layout");
        self
    }
    pub fn changed_update_time(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "update_time")
    }

    pub fn eval_update_time(&self) -> teaql_core::eval::EvalResult<teaql_core::time::Timestamp> {
        if !self.is_loaded("update_time") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "update_time".to_string(), attempted_path: "update_time".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.update_time())
                }}


    pub fn version(&self) -> i64 {
        self.changed_version().and_then(|value| value.try_i64()).unwrap_or(self.version)
    }

    pub fn update_version(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.version = value.try_i64().unwrap_or(self.version.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "version", value);
        self.__load_state.mark_loaded("version").expect("generated field layout");
        self
    }

    pub fn changed_version(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "version")
    }

    pub fn eval_version(&self) -> teaql_core::eval::EvalResult<i64> {
        if !self.is_loaded("version") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "version".to_string(), attempted_path: "version".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.version())
                }}

    pub fn commerce_platform_id(&self) -> u64 {
        self.changed_commerce_platform_id().and_then(|value| value.try_u64()).unwrap_or(self.commerce_platform_id)
    }

    pub fn update_commerce_platform_id(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.commerce_platform_id = value.try_u64().unwrap_or(self.commerce_platform_id.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "commerce_platform_id", value);
        self.__load_state.mark_loaded("commerce_platform_id").expect("generated field layout");
        self
    }

    pub fn changed_commerce_platform_id(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "commerce_platform_id")
    }

    pub fn eval_commerce_platform_id(&self) -> teaql_core::eval::EvalResult<u64> {
        if !self.is_loaded("commerce_platform_id") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "commerce_platform_id".to_string(), attempted_path: "commerce_platform_id".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.commerce_platform_id())
                }}

    pub fn order_status_id(&self) -> u64 {
        self.changed_order_status_id().and_then(|value| value.try_u64()).unwrap_or(self.order_status_id)
    }

    pub(crate) fn update_order_status_id(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.order_status_id = value.try_u64().unwrap_or(self.order_status_id.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "order_status_id", value);
        self.__load_state.mark_loaded("order_status_id").expect("generated field layout");
        self
    }

    pub fn changed_order_status_id(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "order_status_id")
    }

    pub fn eval_order_status_id(&self) -> teaql_core::eval::EvalResult<u64> {
        if !self.is_loaded("order_status_id") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "order_status_id".to_string(), attempted_path: "order_status_id".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.order_status_id())
                }}
    pub fn update_order_status_to_draft(&mut self) -> &mut Self {
        self.update_order_status_id(1001_u64)
    }

    pub fn order_status_is_draft(&self) -> bool {
        self.order_status_id() == 1001_u64
    }
    pub fn update_order_status_to_confirmed(&mut self) -> &mut Self {
        self.update_order_status_id(1002_u64)
    }

    pub fn order_status_is_confirmed(&self) -> bool {
        self.order_status_id() == 1002_u64
    }
    pub fn update_order_status_to_cancelled(&mut self) -> &mut Self {
        self.update_order_status_id(1003_u64)
    }

    pub fn order_status_is_cancelled(&self) -> bool {
        self.order_status_id() == 1003_u64
    }
    pub fn commerce_platform(&self) -> Option<&crate::CommercePlatform> {
        if self.changed_commerce_platform_id().is_some()
            || !self.is_loaded("commerce_platform") {
            return None;
        }
        if let Some(edge) = self.__teaql_runtime_state().resolve_relation_option::<crate::CommercePlatform>(
            <Self as teaql_core::TeaqlEntity>::ENTITY_NAME, self.id(), "commerce_platform",
        ) {
            return edge.as_ref();
        }
        self.commerce_platform.as_deref().or_else(|| {
            self.__teaql_runtime_state().resolve_entity(self.commerce_platform_id())})
    }

    pub fn eval_commerce_platform(&self) -> teaql_core::eval::EvalResult<&crate::CommercePlatform> {
        match self.commerce_platform() {
            Some(v) => teaql_core::eval::EvalResult::Value(v),
            None => teaql_core::eval::EvalResult::NotLoaded { failed_node: "commerce_platform".to_string(), attempted_path: "commerce_platform".to_string() },
        }
    }

    pub fn order_status(&self) -> Option<&crate::OrderStatus> {
        if self.changed_order_status_id().is_some()
            || !self.is_loaded("order_status") {
            return None;
        }
        if let Some(edge) = self.__teaql_runtime_state().resolve_relation_option::<crate::OrderStatus>(
            <Self as teaql_core::TeaqlEntity>::ENTITY_NAME, self.id(), "order_status",
        ) {
            return edge.as_ref();
        }
        self.order_status.as_deref().or_else(|| {
            self.__teaql_runtime_state().resolve_entity(self.order_status_id())})
    }

    pub fn eval_order_status(&self) -> teaql_core::eval::EvalResult<&crate::OrderStatus> {
        match self.order_status() {
            Some(v) => teaql_core::eval::EvalResult::Value(v),
            None => teaql_core::eval::EvalResult::NotLoaded { failed_node: "order_status".to_string(), attempted_path: "order_status".to_string() },
        }
    }
    /// Returns the relation view installed by the query that loaded this entity.
    /// This method never performs an implicit database query.
    pub fn order_item_list(&self) -> teaql_runtime::RelationHandle<'_, teaql_core::SmartList<crate::OrderItem>> {
        self.__teaql_runtime_state().relation_list(
            <Self as teaql_core::TeaqlEntity>::ENTITY_NAME,
            self.id(),
            "order_item_list",
        )
    }

    pub fn eval_order_item_list(&self) -> teaql_core::eval::EvalResult<&teaql_core::SmartList<crate::OrderItem>> {
        let relation = self.order_item_list();
        match relation.state() {
            teaql_runtime::LoadedRelation::Loaded | teaql_runtime::LoadedRelation::Empty => teaql_core::eval::EvalResult::Value(relation.value().expect("loaded list relation must have a value")),
            teaql_runtime::LoadedRelation::NotLoaded => teaql_core::eval::EvalResult::NotLoaded { failed_node: "order_item_list".to_string(), attempted_path: "order_item_list".to_string() },
        }
    }

}

