
package com.example.orderworkflowservice.commerceplatform;

import com.example.orderworkflowservice.customerorder.CustomerOrder;
import com.example.orderworkflowservice.customerorder.CustomerOrderChecker;
import com.example.orderworkflowservice.orderstatus.OrderStatus;
import com.example.orderworkflowservice.orderstatus.OrderStatusChecker;
import io.teaql.core.UserContext;
import io.teaql.core.checker.Checker;
import io.teaql.core.checker.ObjectLocation;
import java.time.LocalDateTime;

public class CommercePlatformChecker implements Checker<CommercePlatform>{

    public String type(){
        return CommercePlatform.INTERNAL_TYPE;
    }

    public void checkAndFix(UserContext _context, CommercePlatform commercePlatform, ObjectLocation _parentLocation){
        if(needCheck(_context, commercePlatform)){
            markAsChecked(_context, commercePlatform);
            doCheck(_context, commercePlatform, _parentLocation);
        }
    }

    public void doCheck(UserContext _context, CommercePlatform commercePlatform, ObjectLocation _parentLocation){
      if((commercePlatform == null)){
         return;
      }
      if(commercePlatform.newItem()){
        if(commercePlatform.getCreateTime() == null){
           commercePlatform.updateCreateTime(_context.evaluate("now"));
           _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "create_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        }if(commercePlatform.getUpdateTime() == null){
           commercePlatform.updateUpdateTime(_context.evaluate("now"));
           _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "update_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        }
      }else if(commercePlatform.updateItem()){
        commercePlatform.updateUpdateTime(_context.evaluate("now"));
        _context.recordFixEvidence(new io.teaql.core.checker.FixEvidence(type(), "update_time", io.teaql.core.checker.FixEvidence.Source.CLOCK, "graphClock"));
        if(!commercePlatform.isPropertyLoaded("name")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "name"), "Mutation requires a fully loaded entity");
        }
        if(!commercePlatform.isPropertyLoaded("create_time")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "create_time"), "Mutation requires a fully loaded entity");
        }
        if(!commercePlatform.isPropertyLoaded("update_time")){
           invalidTypeCheck(_context, newLocation(_parentLocation, "update_time"), "Mutation requires a fully loaded entity");
        }

      }
      checkName(_context, commercePlatform.getProperty(CommercePlatform.NAME_PROPERTY), newLocation(_parentLocation, "name"));
      checkCreateTime(_context, commercePlatform.getProperty(CommercePlatform.CREATE_TIME_PROPERTY), newLocation(_parentLocation, "create_time"));
      checkUpdateTime(_context, commercePlatform.getProperty(CommercePlatform.UPDATE_TIME_PROPERTY), newLocation(_parentLocation, "update_time"));
      for(int i = 0; commercePlatform.getOrderStatusList() != null && i < commercePlatform.getOrderStatusList().size(); i++){
         OrderStatus orderStatus = commercePlatform.getOrderStatusList().get(i);
         new OrderStatusChecker().checkAndFix(_context, orderStatus, newLocation(_parentLocation, "order_status_list", i));
      }
      for(int i = 0; commercePlatform.getCustomerOrderList() != null && i < commercePlatform.getCustomerOrderList().size(); i++){
         CustomerOrder customerOrder = commercePlatform.getCustomerOrderList().get(i);
         new CustomerOrderChecker().checkAndFix(_context, customerOrder, newLocation(_parentLocation, "customer_order_list", i));
      }
    }

    public void checkName(UserContext _context, String name, ObjectLocation _parentLocation){
    requiredCheck(_context, _parentLocation, name);
    if((name == null)){
        return;
    }
    maxStringCheck(_context, _parentLocation, 100, name);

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