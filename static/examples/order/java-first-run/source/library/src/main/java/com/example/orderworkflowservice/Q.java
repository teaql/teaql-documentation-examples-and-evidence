
package com.example.orderworkflowservice;

import io.teaql.core.criteria.Operator;

public class Q  {
  public static com.example.orderworkflowservice.commerceplatform.CommercePlatformRequest<com.example.orderworkflowservice.commerceplatform.CommercePlatform> commercePlatforms(){
      return new com.example.orderworkflowservice.commerceplatform.CommercePlatformRequest(com.example.orderworkflowservice.commerceplatform.CommercePlatform.class).selectSelf().withVersion(Operator.GREATER_THAN, 0l);
  }
  public static com.example.orderworkflowservice.commerceplatform.CommercePlatformRequest<com.example.orderworkflowservice.commerceplatform.CommercePlatform> commercePlatformsWithMinimalFields(){
      return new com.example.orderworkflowservice.commerceplatform.CommercePlatformRequest(com.example.orderworkflowservice.commerceplatform.CommercePlatform.class).withVersion(Operator.GREATER_THAN, 0l);
  }



  public static com.example.orderworkflowservice.orderstatus.OrderStatusRequest<com.example.orderworkflowservice.orderstatus.OrderStatus> orderStatuses(){
      return new com.example.orderworkflowservice.orderstatus.OrderStatusRequest(com.example.orderworkflowservice.orderstatus.OrderStatus.class).selectSelf().withVersion(Operator.GREATER_THAN, 0l);
  }
  public static com.example.orderworkflowservice.orderstatus.OrderStatusRequest<com.example.orderworkflowservice.orderstatus.OrderStatus> orderStatusesWithMinimalFields(){
      return new com.example.orderworkflowservice.orderstatus.OrderStatusRequest(com.example.orderworkflowservice.orderstatus.OrderStatus.class).withVersion(Operator.GREATER_THAN, 0l);
  }



  public static com.example.orderworkflowservice.customerorder.CustomerOrderRequest<com.example.orderworkflowservice.customerorder.CustomerOrder> customerOrders(){
      return new com.example.orderworkflowservice.customerorder.CustomerOrderRequest(com.example.orderworkflowservice.customerorder.CustomerOrder.class).selectSelf().withVersion(Operator.GREATER_THAN, 0l);
  }
  public static com.example.orderworkflowservice.customerorder.CustomerOrderRequest<com.example.orderworkflowservice.customerorder.CustomerOrder> customerOrdersWithMinimalFields(){
      return new com.example.orderworkflowservice.customerorder.CustomerOrderRequest(com.example.orderworkflowservice.customerorder.CustomerOrder.class).withVersion(Operator.GREATER_THAN, 0l);
  }



  public static com.example.orderworkflowservice.orderitem.OrderItemRequest<com.example.orderworkflowservice.orderitem.OrderItem> orderItems(){
      return new com.example.orderworkflowservice.orderitem.OrderItemRequest(com.example.orderworkflowservice.orderitem.OrderItem.class).selectSelf().withVersion(Operator.GREATER_THAN, 0l);
  }
  public static com.example.orderworkflowservice.orderitem.OrderItemRequest<com.example.orderworkflowservice.orderitem.OrderItem> orderItemsWithMinimalFields(){
      return new com.example.orderworkflowservice.orderitem.OrderItemRequest(com.example.orderworkflowservice.orderitem.OrderItem.class).withVersion(Operator.GREATER_THAN, 0l);
  }



}