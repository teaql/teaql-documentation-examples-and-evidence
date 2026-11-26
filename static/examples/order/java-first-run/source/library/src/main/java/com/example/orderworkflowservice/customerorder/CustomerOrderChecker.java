
package com.example.orderworkflowservice.customerorder;

import com.example.orderworkflowservice.commerceplatform.CommercePlatform;
import com.example.orderworkflowservice.commerceplatform.CommercePlatformChecker;
import com.example.orderworkflowservice.orderitem.OrderItem;
import com.example.orderworkflowservice.orderitem.OrderItemChecker;
import com.example.orderworkflowservice.orderstatus.OrderStatus;
import com.example.orderworkflowservice.orderstatus.OrderStatusChecker;
import io.teaql.core.UserContext;
import io.teaql.core.checker.Checker;
import io.teaql.core.checker.ObjectLocation;
import java.time.LocalDateTime;

public class CustomerOrderChecker implements Checker<CustomerOrder>{

    public String type(){
        return CustomerOrder.INTERNAL_TYPE;
    }

    public void checkAndFix(UserContext _context, CustomerOrder customerOrder, ObjectLocation _parentLocation){
        if(needCheck(_context, customerOrder)){
            markAsChecked(_context, customerOrder);
            doCheck(_context, customerOrder, _parentLocation);
        }
    }

    public void doCheck(UserContext _context, CustomerOrder customerOrder, ObjectLocation _parentLocation){
      if((customerOrder == null)){
         return;
      }
      if(customerOrder.newItem()){
        if(customerOrder.getCreateTime() == null){
           customerOrder.updateCreateTime(_context.evaluate("now"));
           _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "create_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        }if(customerOrder.getUpdateTime() == null){
           customerOrder.updateUpdateTime(_context.evaluate("now"));
           _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "update_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        }
      }else if(customerOrder.updateItem()){
        customerOrder.updateUpdateTime(_context.evaluate("now"));
        _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "update_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        if(!customerOrder.isPropertyLoaded("commerce_platform")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "commerce_platform"), "Mutation requires a fully loaded entity");
        }
        if(!customerOrder.isPropertyLoaded("order_status")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "order_status"), "Mutation requires a fully loaded entity");
        }
        if(!customerOrder.isPropertyLoaded("order_number")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "order_number"), "Mutation requires a fully loaded entity");
        }
        if(!customerOrder.isPropertyLoaded("buyer_reference")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "buyer_reference"), "Mutation requires a fully loaded entity");
        }
        if(!customerOrder.isPropertyLoaded("currency_code")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "currency_code"), "Mutation requires a fully loaded entity");
        }
        if(!customerOrder.isPropertyLoaded("total_minor")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "total_minor"), "Mutation requires a fully loaded entity");
        }
        if(!customerOrder.isPropertyLoaded("order_note")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "order_note"), "Mutation requires a fully loaded entity");
        }
        if(!customerOrder.isPropertyLoaded("create_time")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "create_time"), "Mutation requires a fully loaded entity");
        }
        if(!customerOrder.isPropertyLoaded("update_time")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "update_time"), "Mutation requires a fully loaded entity");
        }

      }
      checkCommercePlatform(_context, customerOrder.getProperty(CustomerOrder.COMMERCE_PLATFORM_PROPERTY), newLocation(_parentLocation, "commerce_platform"));
      checkOrderStatus(_context, customerOrder.getProperty(CustomerOrder.ORDER_STATUS_PROPERTY), newLocation(_parentLocation, "order_status"));
      checkOrderNumber(_context, customerOrder.getProperty(CustomerOrder.ORDER_NUMBER_PROPERTY), newLocation(_parentLocation, "order_number"));
      checkBuyerReference(_context, customerOrder.getProperty(CustomerOrder.BUYER_REFERENCE_PROPERTY), newLocation(_parentLocation, "buyer_reference"));
      checkCurrencyCode(_context, customerOrder.getProperty(CustomerOrder.CURRENCY_CODE_PROPERTY), newLocation(_parentLocation, "currency_code"));
      checkTotalMinor(_context, customerOrder.getProperty(CustomerOrder.TOTAL_MINOR_PROPERTY), newLocation(_parentLocation, "total_minor"));
      checkOrderNote(_context, customerOrder.getProperty(CustomerOrder.ORDER_NOTE_PROPERTY), newLocation(_parentLocation, "order_note"));
      checkCreateTime(_context, customerOrder.getProperty(CustomerOrder.CREATE_TIME_PROPERTY), newLocation(_parentLocation, "create_time"));
      checkUpdateTime(_context, customerOrder.getProperty(CustomerOrder.UPDATE_TIME_PROPERTY), newLocation(_parentLocation, "update_time"));
      for(int i = 0; customerOrder.getOrderItemList() != null && i < customerOrder.getOrderItemList().size(); i++){
         OrderItem orderItem = customerOrder.getOrderItemList().get(i);
         new OrderItemChecker().checkAndFix(_context, orderItem, newLocation(_parentLocation, "order_item_list", i));
      }
    }

    public void checkCommercePlatform(UserContext _context, CommercePlatform commercePlatform, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, commercePlatform);
    if((commercePlatform == null)){
        return;
    }
    new CommercePlatformChecker().checkAndFix(_context, commercePlatform, _parentLocation);
    }
    public void checkOrderStatus(UserContext _context, OrderStatus orderStatus, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, orderStatus);
    if((orderStatus == null)){
        return;
    }
    new OrderStatusChecker().checkAndFix(_context, orderStatus, _parentLocation);
    }
    public void checkOrderNumber(UserContext _context, String orderNumber, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, orderNumber);
    if((orderNumber == null)){
        return;
    }
    maxStringCheck(_context, _parentLocation, 100, orderNumber);

    }
    public void checkBuyerReference(UserContext _context, String buyerReference, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, buyerReference);
    if((buyerReference == null)){
        return;
    }
    maxStringCheck(_context, _parentLocation, 100, buyerReference);

    }
    public void checkCurrencyCode(UserContext _context, String currencyCode, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, currencyCode);
    if((currencyCode == null)){
        return;
    }
    maxStringCheck(_context, _parentLocation, 100, currencyCode);

    }
    public void checkTotalMinor(UserContext _context, Integer totalMinor, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, totalMinor);
    if((totalMinor == null)){
        return;
    }
    }
    public void checkOrderNote(UserContext _context, String orderNote, ObjectLocation _parentLocation){
    if((orderNote == null)){
        return;
    }
    maxStringCheck(_context, _parentLocation, 100, orderNote);

    }
    public void checkCreateTime(UserContext _context, LocalDateTime createTime, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, createTime);
    if((createTime == null)){
        return;
    }
    }
    public void checkUpdateTime(UserContext _context, LocalDateTime updateTime, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, updateTime);
    if((updateTime == null)){
        return;
    }
    }
}