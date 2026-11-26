use teaql_core::Expr;

use crate::*;

pub struct PurposedQuery<T> {
    pub inner: T,
    pub purpose: String,
}

impl<T> PurposedQuery<T> {
    pub fn new(inner: T, purpose: impl Into<String>) -> Self {
        let purpose = purpose.into();
        assert!(!purpose.trim().is_empty(), "query purpose must not be empty");
        Self { inner, purpose }
    }
}

pub struct Q;

impl Q {
    pub fn commerce_platforms() -> CommercePlatformRequest {
        CommercePlatformRequest::new()
            .select_self()
            .and_filter(Expr::gt("version", 0_i64))
    }

    pub fn commerce_platforms_minimal() -> CommercePlatformRequest {
        CommercePlatformRequest::new()
            .and_filter(Expr::gt("version", 0_i64))
    }

    pub fn commerce_platforms_with_children() -> CommercePlatformRequest {
        CommercePlatformRequest::new()
            .unlimited()
            .select_self_fields()
            .enhance_children_if_needed()
    }



    pub fn order_statuses() -> OrderStatusRequest {
        OrderStatusRequest::new()
            .select_self()
            .and_filter(Expr::gt("version", 0_i64))
    }

    pub fn order_statuses_minimal() -> OrderStatusRequest {
        OrderStatusRequest::new()
            .and_filter(Expr::gt("version", 0_i64))
    }

    pub fn order_statuses_with_children() -> OrderStatusRequest {
        OrderStatusRequest::new()
            .unlimited()
            .select_self_fields()
            .enhance_children_if_needed()
    }



    pub fn customer_orders() -> CustomerOrderRequest {
        CustomerOrderRequest::new()
            .select_self()
            .and_filter(Expr::gt("version", 0_i64))
    }

    pub fn customer_orders_minimal() -> CustomerOrderRequest {
        CustomerOrderRequest::new()
            .and_filter(Expr::gt("version", 0_i64))
    }

    pub fn customer_orders_with_children() -> CustomerOrderRequest {
        CustomerOrderRequest::new()
            .unlimited()
            .select_self_fields()
            .enhance_children_if_needed()
    }



    pub fn order_items() -> OrderItemRequest {
        OrderItemRequest::new()
            .select_self()
            .and_filter(Expr::gt("version", 0_i64))
    }

    pub fn order_items_minimal() -> OrderItemRequest {
        OrderItemRequest::new()
            .and_filter(Expr::gt("version", 0_i64))
    }

    pub fn order_items_with_children() -> OrderItemRequest {
        OrderItemRequest::new()
            .unlimited()
            .select_self_fields()
            .enhance_children_if_needed()
    }


}