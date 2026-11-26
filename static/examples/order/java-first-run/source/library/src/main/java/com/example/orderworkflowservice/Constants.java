
package com.example.orderworkflowservice;

import com.example.orderworkflowservice.commerceplatform.CommercePlatform;
import com.example.orderworkflowservice.orderstatus.OrderStatus;

public interface Constants  {
  public static final long COMMERCE_PLATFORM_ID = 1l;
  public static final CommercePlatform COMMERCE_PLATFORM = CommercePlatform.refer(COMMERCE_PLATFORM_ID);
  public static final long ORDER_STATUS_DRAFT_ID = 1001l ;
  public static final OrderStatus ORDER_STATUS_DRAFT = OrderStatus.refer(ORDER_STATUS_DRAFT_ID);public static final long ORDER_STATUS_CONFIRMED_ID = 1002l ;
  public static final OrderStatus ORDER_STATUS_CONFIRMED = OrderStatus.refer(ORDER_STATUS_CONFIRMED_ID);public static final long ORDER_STATUS_CANCELLED_ID = 1003l ;
  public static final OrderStatus ORDER_STATUS_CANCELLED = OrderStatus.refer(ORDER_STATUS_CANCELLED_ID);
}