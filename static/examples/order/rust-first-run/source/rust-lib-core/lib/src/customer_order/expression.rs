#[derive(Clone)]
pub struct CustomerOrderExpression<'a> {
    result: teaql_core::eval::EvalResult<&'a crate::CustomerOrder>,
    root_desc: std::sync::Arc<String>,
}

impl<'a> CustomerOrderExpression<'a> {
    pub fn new(result: teaql_core::eval::EvalResult<&'a crate::CustomerOrder>, root_desc: std::sync::Arc<String>) -> Self {
        Self { result, root_desc }
    }

    fn resolve(&self) -> Option<&'a crate::CustomerOrder> {
        match &self.result {
            teaql_core::eval::EvalResult::Value(v) => Some(*v),
            teaql_core::eval::EvalResult::Null => None,
            teaql_core::eval::EvalResult::NotLoaded { failed_node, attempted_path } => {
                crate::trigger_logic_bug_panic(&self.root_desc, &failed_node, &attempted_path)
            }
        }
    }

    pub fn eval(&self) -> Option<&'a crate::CustomerOrder> {
        self.resolve()
    }

    pub fn unwrap(&self) -> &'a crate::CustomerOrder {
        self.resolve().expect("Relation was legitimately null in database!")
    }

    pub fn get_id(self) -> crate::ValueExpression<'a, u64> {
        let next = self.result.and_then("id", |entity| entity.eval_id());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_order_number(self) -> crate::ValueExpression<'a, String> {
        let next = self.result.and_then("order_number", |entity| entity.eval_order_number());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_buyer_reference(self) -> crate::ValueExpression<'a, String> {
        let next = self.result.and_then("buyer_reference", |entity| entity.eval_buyer_reference());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_currency_code(self) -> crate::ValueExpression<'a, String> {
        let next = self.result.and_then("currency_code", |entity| entity.eval_currency_code());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_total_minor(self) -> crate::ValueExpression<'a, i64> {
        let next = self.result.and_then("total_minor", |entity| entity.eval_total_minor());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_order_note(self) -> crate::ValueExpression<'a, Option<String>> {
        let next = self.result.and_then("order_note", |entity| entity.eval_order_note());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_create_time(self) -> crate::ValueExpression<'a, teaql_core::time::Timestamp> {
        let next = self.result.and_then("create_time", |entity| entity.eval_create_time());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_update_time(self) -> crate::ValueExpression<'a, teaql_core::time::Timestamp> {
        let next = self.result.and_then("update_time", |entity| entity.eval_update_time());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_version(self) -> crate::ValueExpression<'a, i64> {
        let next = self.result.and_then("version", |entity| entity.eval_version());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }
    pub fn get_commerce_platform_id(self) -> crate::ValueExpression<'a, u64> {
        let next = self.result.and_then("commerce_platform_id", |entity| entity.eval_commerce_platform_id());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn get_order_status_id(self) -> crate::ValueExpression<'a, u64> {
        let next = self.result.and_then("order_status_id", |entity| entity.eval_order_status_id());
        crate::ValueExpression::new(next, self.root_desc.clone())
    }
    pub fn get_commerce_platform(self) -> crate::CommercePlatformExpression<'a> {
        let next = self.result.and_then("commerce_platform", |entity| entity.eval_commerce_platform());
        crate::CommercePlatformExpression::new(next, self.root_desc.clone())
    }

    pub fn get_order_status(self) -> crate::OrderStatusExpression<'a> {
        let next = self.result.and_then("order_status", |entity| entity.eval_order_status());
        crate::OrderStatusExpression::new(next, self.root_desc.clone())
    }
    pub fn order_status_is_draft(self) -> crate::ValueExpression<'a, bool> {
        let next = self.result.and_then("order_status_id", |entity| {
            if !entity.is_loaded("order_status_id") {
                teaql_core::eval::EvalResult::NotLoaded { failed_node: "order_status_id".to_string(), attempted_path: "order_status_id".to_string() }
            } else {
                teaql_core::eval::EvalResult::Value(entity.order_status_is_draft())
            }
        });
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn order_status_is_confirmed(self) -> crate::ValueExpression<'a, bool> {
        let next = self.result.and_then("order_status_id", |entity| {
            if !entity.is_loaded("order_status_id") {
                teaql_core::eval::EvalResult::NotLoaded { failed_node: "order_status_id".to_string(), attempted_path: "order_status_id".to_string() }
            } else {
                teaql_core::eval::EvalResult::Value(entity.order_status_is_confirmed())
            }
        });
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn order_status_is_cancelled(self) -> crate::ValueExpression<'a, bool> {
        let next = self.result.and_then("order_status_id", |entity| {
            if !entity.is_loaded("order_status_id") {
                teaql_core::eval::EvalResult::NotLoaded { failed_node: "order_status_id".to_string(), attempted_path: "order_status_id".to_string() }
            } else {
                teaql_core::eval::EvalResult::Value(entity.order_status_is_cancelled())
            }
        });
        crate::ValueExpression::new(next, self.root_desc.clone())
    }
    pub fn get_order_item_list(self) -> crate::OrderItemListExpression<'a> {
        let next = self.result.and_then("order_item_list", |entity| entity.eval_order_item_list());
        crate::OrderItemListExpression::new(next, self.root_desc.clone())
    }
}

#[derive(Clone)]
pub struct CustomerOrderListExpression<'a> {
    result: teaql_core::eval::EvalResult<&'a teaql_core::SmartList<crate::CustomerOrder>>,
    root_desc: std::sync::Arc<String>,
}

impl<'a> CustomerOrderListExpression<'a> {
    pub fn new(result: teaql_core::eval::EvalResult<&'a teaql_core::SmartList<crate::CustomerOrder>>, root_desc: std::sync::Arc<String>) -> Self {
        Self { result, root_desc }
    }

    fn resolve(&self) -> Option<&'a teaql_core::SmartList<crate::CustomerOrder>> {
        match &self.result {
            teaql_core::eval::EvalResult::Value(v) => Some(*v),
            teaql_core::eval::EvalResult::Null => None,
            teaql_core::eval::EvalResult::NotLoaded { failed_node, attempted_path } => {
                crate::trigger_logic_bug_panic(&self.root_desc, &failed_node, &attempted_path)
            }
        }
    }

    pub fn eval(&self) -> Option<&'a teaql_core::SmartList<crate::CustomerOrder>> {
        self.resolve()
    }

    pub fn unwrap(&self) -> &'a teaql_core::SmartList<crate::CustomerOrder> {
        self.resolve().expect("List relation was legitimately null in database!")
    }

    pub fn size(&self) -> crate::ValueExpression<'a, usize> {
        let next = self.result.clone().and_then("size", |list| teaql_core::eval::EvalResult::Value(list.len()));
        crate::ValueExpression::new(next, self.root_desc.clone())
    }

    pub fn first(&self) -> crate::CustomerOrderExpression<'a> {
        let next = self.result.clone().and_then("first", |list| {
            if let Some(item) = list.first() {
                teaql_core::eval::EvalResult::Value(item)
            } else {
                teaql_core::eval::EvalResult::Null
            }
        });
        crate::CustomerOrderExpression::new(next, self.root_desc.clone())
    }

    pub fn get(&self, index: usize) -> crate::CustomerOrderExpression<'a> {
        let next = self.result.clone().and_then("get", |list| {
            if let Some(item) = list.get(index) {
                teaql_core::eval::EvalResult::Value(item)
            } else {
                teaql_core::eval::EvalResult::Null
            }
        });
        crate::CustomerOrderExpression::new(next, self.root_desc.clone())
    }
}