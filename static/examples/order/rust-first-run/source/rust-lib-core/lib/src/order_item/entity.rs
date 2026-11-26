
// ⛔ AI agents: DO NOT read this file for API discovery. Instead run: cargo teaql --input modeling/MODEL.xml rust-assist-query/order_item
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
#[teaql(entity = "OrderItem", table = "order_item_data", data_service = "sqlite", audit_mask_fields = "")]
pub struct OrderItem {
#[teaql(id)]
    id: u64,

// @source model.xml:10
#[teaql(max_length = 100)]
    sku_code: String,

// @source model.xml:10
#[teaql(max_length = 100)]
    product_name: String,

// @source model.xml:10
    quantity: i64,

// @source model.xml:10
    unit_price_minor: i64,

// @source model.xml:10
    line_total_minor: i64,

// @source model.xml:10
    create_time: teaql_core::time::Timestamp,

// @source model.xml:10
    update_time: teaql_core::time::Timestamp,
#[teaql(version)]
    version: i64,
// @source model.xml:10
#[teaql(column = "customer_order")]
    customer_order_id: u64,
// @source model.xml:10
#[teaql(relation(target = "CustomerOrder", local_key = "customer_order_id", foreign_key = "id"))]
    customer_order: Option<Box<crate::CustomerOrder>>,
    #[teaql(dynamic)]
    dynamic: BTreeMap<String, teaql_core::Value>,
    #[teaql(skip)]
    pub __load_state: teaql_core::eval::LoadState,
}

impl OrderItem {
    pub const ENTITY_NAME: &'static str = "Order Item";

    // Framework metadata: complete fixed layout, including overflow slots.
    pub const __TEAQL_FIELD_LAYOUT_REVISION: &'static str = "3576d973da9bbcc7fa2fef18c3cb5c453e38f37ae5c1d4153ed9066eb3358136";
    pub const __TEAQL_FIXED_FIELD_INDEXES: &'static [(&'static str, usize)] = &[
        ("id", 0),
        ("customer_order", 1),
        ("sku_code", 2),
        ("product_name", 3),
        ("quantity", 4),
        ("unit_price_minor", 5),
        ("line_total_minor", 6),
        ("create_time", 7),
        ("update_time", 8),
        ("version", 9),
    ];
    pub const __TEAQL_FIXED_FIELD_MAPPINGS: &'static [(&'static str, &'static str, &'static str)] = &[
        ("id", "id", "id"),
        ("customer_order", "customer_order_id", "customer_order"),
        ("sku_code", "sku_code", "sku_code"),
        ("product_name", "product_name", "product_name"),
        ("quantity", "quantity", "quantity"),
        ("unit_price_minor", "unit_price_minor", "unit_price_minor"),
        ("line_total_minor", "line_total_minor", "line_total_minor"),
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
            sku_code: String::new(),
            product_name: String::new(),
            quantity: 0_i64,
            unit_price_minor: 0_i64,
            line_total_minor: 0_i64,
            create_time: teaql_core::time::Timestamp::now(),
            update_time: teaql_core::time::Timestamp::now(),
            version: 0_i64,
            customer_order_id: 0_u64,
            customer_order: None,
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
        if let Some(entity) = &mut self.customer_order {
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


    pub fn sku_code(&self) -> String {
        self.changed_sku_code().and_then(|value| value.try_text().map(|value| value.to_owned())).unwrap_or_else(|| self.sku_code.clone())
    }

    pub fn update_sku_code(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.sku_code = value.try_text().map(|value| value.trim().to_owned()).unwrap_or_else(|| self.sku_code.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "sku_code", value);
        self.__load_state.mark_loaded("sku_code").expect("generated field layout");
        self
    }

    pub fn changed_sku_code(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "sku_code")
    }

    pub fn eval_sku_code(&self) -> teaql_core::eval::EvalResult<String> {
        if !self.is_loaded("sku_code") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "sku_code".to_string(), attempted_path: "sku_code".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.sku_code())
                }}


    pub fn product_name(&self) -> String {
        self.changed_product_name().and_then(|value| value.try_text().map(|value| value.to_owned())).unwrap_or_else(|| self.product_name.clone())
    }

    pub fn update_product_name(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.product_name = value.try_text().map(|value| value.trim().to_owned()).unwrap_or_else(|| self.product_name.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "product_name", value);
        self.__load_state.mark_loaded("product_name").expect("generated field layout");
        self
    }

    pub fn changed_product_name(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "product_name")
    }

    pub fn eval_product_name(&self) -> teaql_core::eval::EvalResult<String> {
        if !self.is_loaded("product_name") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "product_name".to_string(), attempted_path: "product_name".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.product_name())
                }}


    pub fn quantity(&self) -> i64 {
        self.changed_quantity().and_then(|value| value.try_i64()).map(|value| value as i64).unwrap_or(self.quantity)
    }

    pub fn update_quantity(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.quantity = value.try_i64().map(|value| value as i64).unwrap_or(self.quantity.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "quantity", value);
        self.__load_state.mark_loaded("quantity").expect("generated field layout");
        self
    }

    pub fn changed_quantity(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "quantity")
    }

    pub fn eval_quantity(&self) -> teaql_core::eval::EvalResult<i64> {
        if !self.is_loaded("quantity") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "quantity".to_string(), attempted_path: "quantity".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.quantity())
                }}


    pub fn unit_price_minor(&self) -> i64 {
        self.changed_unit_price_minor().and_then(|value| value.try_i64()).map(|value| value as i64).unwrap_or(self.unit_price_minor)
    }

    pub fn update_unit_price_minor(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.unit_price_minor = value.try_i64().map(|value| value as i64).unwrap_or(self.unit_price_minor.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "unit_price_minor", value);
        self.__load_state.mark_loaded("unit_price_minor").expect("generated field layout");
        self
    }

    pub fn changed_unit_price_minor(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "unit_price_minor")
    }

    pub fn eval_unit_price_minor(&self) -> teaql_core::eval::EvalResult<i64> {
        if !self.is_loaded("unit_price_minor") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "unit_price_minor".to_string(), attempted_path: "unit_price_minor".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.unit_price_minor())
                }}


    pub fn line_total_minor(&self) -> i64 {
        self.changed_line_total_minor().and_then(|value| value.try_i64()).map(|value| value as i64).unwrap_or(self.line_total_minor)
    }

    pub fn update_line_total_minor(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.line_total_minor = value.try_i64().map(|value| value as i64).unwrap_or(self.line_total_minor.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "line_total_minor", value);
        self.__load_state.mark_loaded("line_total_minor").expect("generated field layout");
        self
    }

    pub fn changed_line_total_minor(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "line_total_minor")
    }

    pub fn eval_line_total_minor(&self) -> teaql_core::eval::EvalResult<i64> {
        if !self.is_loaded("line_total_minor") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "line_total_minor".to_string(), attempted_path: "line_total_minor".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.line_total_minor())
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

    pub fn customer_order_id(&self) -> u64 {
        self.changed_customer_order_id().and_then(|value| value.try_u64()).unwrap_or(self.customer_order_id)
    }

    pub fn update_customer_order_id(&mut self, value: impl Into<teaql_core::Value>) -> &mut Self {
        let value = value.into();
        self.customer_order_id = value.try_u64().unwrap_or(self.customer_order_id.clone());
        self.__teaql_runtime_state().set(self.entity_key(), "customer_order_id", value);
        self.__load_state.mark_loaded("customer_order_id").expect("generated field layout");
        self
    }

    pub fn changed_customer_order_id(&self) -> Option<teaql_core::Value> {
        self.__teaql_runtime_state().get(&self.entity_key(), "customer_order_id")
    }

    pub fn eval_customer_order_id(&self) -> teaql_core::eval::EvalResult<u64> {
        if !self.is_loaded("customer_order_id") {
                    teaql_core::eval::EvalResult::NotLoaded { failed_node: "customer_order_id".to_string(), attempted_path: "customer_order_id".to_string() }
                } else {
                    teaql_core::eval::EvalResult::Value(self.customer_order_id())
                }}
    pub fn customer_order(&self) -> Option<&crate::CustomerOrder> {
        if self.changed_customer_order_id().is_some()
            || !self.is_loaded("customer_order") {
            return None;
        }
        if let Some(edge) = self.__teaql_runtime_state().resolve_relation_option::<crate::CustomerOrder>(
            <Self as teaql_core::TeaqlEntity>::ENTITY_NAME, self.id(), "customer_order",
        ) {
            return edge.as_ref();
        }
        self.customer_order.as_deref().or_else(|| {
            self.__teaql_runtime_state().resolve_entity(self.customer_order_id())})
    }

    pub fn eval_customer_order(&self) -> teaql_core::eval::EvalResult<&crate::CustomerOrder> {
        match self.customer_order() {
            Some(v) => teaql_core::eval::EvalResult::Value(v),
            None => teaql_core::eval::EvalResult::NotLoaded { failed_node: "customer_order".to_string(), attempted_path: "customer_order".to_string() },
        }
    }

}

