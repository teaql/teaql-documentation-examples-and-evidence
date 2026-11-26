
package com.example.orderworkflowservice.orderitem;

import com.example.orderworkflowservice.customerorder.CustomerOrder;
import com.example.orderworkflowservice.customerorder.CustomerOrderChecker;
import io.teaql.core.UserContext;
import io.teaql.core.checker.Checker;
import io.teaql.core.checker.ObjectLocation;
import java.time.LocalDateTime;

public class OrderItemChecker implements Checker<OrderItem>{

    public String type(){
        return OrderItem.INTERNAL_TYPE;
    }

    public void checkAndFix(UserContext _context, OrderItem orderItem, ObjectLocation _parentLocation){
        if(needCheck(_context, orderItem)){
            markAsChecked(_context, orderItem);
            doCheck(_context, orderItem, _parentLocation);
        }
    }

    public void doCheck(UserContext _context, OrderItem orderItem, ObjectLocation _parentLocation){
      if((orderItem == null)){
         return;
      }
      if(orderItem.newItem()){
        if(orderItem.getCreateTime() == null){
           orderItem.updateCreateTime(_context.evaluate("now"));
           _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "create_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        }if(orderItem.getUpdateTime() == null){
           orderItem.updateUpdateTime(_context.evaluate("now"));
           _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "update_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        }
      }else if(orderItem.updateItem()){
        orderItem.updateUpdateTime(_context.evaluate("now"));
        _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "update_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        if(!orderItem.isPropertyLoaded("customer_order")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "customer_order"), "Mutation requires a fully loaded entity");
        }
        if(!orderItem.isPropertyLoaded("sku_code")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "sku_code"), "Mutation requires a fully loaded entity");
        }
        if(!orderItem.isPropertyLoaded("product_name")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "product_name"), "Mutation requires a fully loaded entity");
        }
        if(!orderItem.isPropertyLoaded("quantity")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "quantity"), "Mutation requires a fully loaded entity");
        }
        if(!orderItem.isPropertyLoaded("unit_price_minor")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "unit_price_minor"), "Mutation requires a fully loaded entity");
        }
        if(!orderItem.isPropertyLoaded("line_total_minor")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "line_total_minor"), "Mutation requires a fully loaded entity");
        }
        if(!orderItem.isPropertyLoaded("create_time")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "create_time"), "Mutation requires a fully loaded entity");
        }
        if(!orderItem.isPropertyLoaded("update_time")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "update_time"), "Mutation requires a fully loaded entity");
        }

      }
      checkCustomerOrder(_context, orderItem.getProperty(OrderItem.CUSTOMER_ORDER_PROPERTY), newLocation(_parentLocation, "customer_order"));
      checkSkuCode(_context, orderItem.getProperty(OrderItem.SKU_CODE_PROPERTY), newLocation(_parentLocation, "sku_code"));
      checkProductName(_context, orderItem.getProperty(OrderItem.PRODUCT_NAME_PROPERTY), newLocation(_parentLocation, "product_name"));
      checkQuantity(_context, orderItem.getProperty(OrderItem.QUANTITY_PROPERTY), newLocation(_parentLocation, "quantity"));
      checkUnitPriceMinor(_context, orderItem.getProperty(OrderItem.UNIT_PRICE_MINOR_PROPERTY), newLocation(_parentLocation, "unit_price_minor"));
      checkLineTotalMinor(_context, orderItem.getProperty(OrderItem.LINE_TOTAL_MINOR_PROPERTY), newLocation(_parentLocation, "line_total_minor"));
      checkCreateTime(_context, orderItem.getProperty(OrderItem.CREATE_TIME_PROPERTY), newLocation(_parentLocation, "create_time"));
      checkUpdateTime(_context, orderItem.getProperty(OrderItem.UPDATE_TIME_PROPERTY), newLocation(_parentLocation, "update_time"));
    }

    public void checkCustomerOrder(UserContext _context, CustomerOrder customerOrder, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, customerOrder);
    if((customerOrder == null)){
        return;
    }
    new CustomerOrderChecker().checkAndFix(_context, customerOrder, _parentLocation);
    }
    public void checkSkuCode(UserContext _context, String skuCode, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, skuCode);
    if((skuCode == null)){
        return;
    }
    maxStringCheck(_context, _parentLocation, 100, skuCode);

    }
    public void checkProductName(UserContext _context, String productName, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, productName);
    if((productName == null)){
        return;
    }
    maxStringCheck(_context, _parentLocation, 100, productName);

    }
    public void checkQuantity(UserContext _context, Integer quantity, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, quantity);
    if((quantity == null)){
        return;
    }
    }
    public void checkUnitPriceMinor(UserContext _context, Integer unitPriceMinor, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, unitPriceMinor);
    if((unitPriceMinor == null)){
        return;
    }
    }
    public void checkLineTotalMinor(UserContext _context, Integer lineTotalMinor, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, lineTotalMinor);
    if((lineTotalMinor == null)){
        return;
    }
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