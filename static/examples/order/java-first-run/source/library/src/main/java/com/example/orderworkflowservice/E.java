
package com.example.orderworkflowservice;

import com.example.orderworkflowservice.commerceplatform.CommercePlatform;
import com.example.orderworkflowservice.commerceplatform.CommercePlatformExpression;
import com.example.orderworkflowservice.customerorder.CustomerOrder;
import com.example.orderworkflowservice.customerorder.CustomerOrderExpression;
import com.example.orderworkflowservice.orderitem.OrderItem;
import com.example.orderworkflowservice.orderitem.OrderItemExpression;
import com.example.orderworkflowservice.orderstatus.OrderStatus;
import com.example.orderworkflowservice.orderstatus.OrderStatusExpression;
import io.teaql.core.value.ValueExpression;

public class E  {
  public static CommercePlatformExpression<CommercePlatform, CommercePlatform, CommercePlatform> commercePlatform(CommercePlatform commercePlatform){
      return new CommercePlatformExpression(new ValueExpression(commercePlatform));
  }
  public static OrderStatusExpression<OrderStatus, OrderStatus, OrderStatus> orderStatus(OrderStatus orderStatus){
      return new OrderStatusExpression(new ValueExpression(orderStatus));
  }
  public static CustomerOrderExpression<CustomerOrder, CustomerOrder, CustomerOrder> customerOrder(CustomerOrder customerOrder){
      return new CustomerOrderExpression(new ValueExpression(customerOrder));
  }
  public static OrderItemExpression<OrderItem, OrderItem, OrderItem> orderItem(OrderItem orderItem){
      return new OrderItemExpression(new ValueExpression(orderItem));
  }
}