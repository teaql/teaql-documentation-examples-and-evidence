
package com.example.orderworkflowservice.customerorder;

import com.example.orderworkflowservice.commerceplatform.CommercePlatform;
import com.example.orderworkflowservice.commerceplatform.CommercePlatformExpression;
import com.example.orderworkflowservice.orderitem.OrderItem;
import com.example.orderworkflowservice.orderitem.OrderItemListExpression;
import com.example.orderworkflowservice.orderstatus.OrderStatus;
import com.example.orderworkflowservice.orderstatus.OrderStatusExpression;
import io.teaql.core.UserContext;
import io.teaql.core.value.BaseEntityExpression;
import io.teaql.core.value.Expression;
import io.teaql.core.value.ExpressionAdaptor;
import java.time.LocalDateTime;
import java.util.function.Function;

public class CustomerOrderExpression<T, E, U extends CustomerOrder> extends ExpressionAdaptor<T, E, U> implements BaseEntityExpression<T, U> {
    public CustomerOrderExpression(Expression<T, U> expression){
        super(expression);
    }

    public CustomerOrderExpression(Expression<T, E> expression, Function<E, U> function){
        super(expression, function);
    }

     public CustomerOrderExpression<T, U, U> updateId(Long id){
        return new CustomerOrderExpression(this, $it -> {((CustomerOrder)$it).__internalSet("id", id); return this;});
     }

     public CustomerOrderExpression<T, U, U> save(UserContext userContext){
        return new CustomerOrderExpression(this, $it -> ((CustomerOrder)$it).auditAs("Saved by Expression").save(userContext));
     }

     public CustomerOrderExpression<T, U, U> save(String intent, UserContext userContext){
        return new CustomerOrderExpression(this, $it -> ((CustomerOrder)$it).auditAs(intent).save(userContext));
     }

     public boolean isNull() {
        return resolve() == null;
     }


    public CommercePlatformExpression<T, U, CommercePlatform> getCommercePlatform(){
       return new CommercePlatformExpression(loaded("commerce_platform", CustomerOrder::getCommercePlatform));
    }

    public CustomerOrderExpression<T, U, U> updateCommercePlatform(CommercePlatform commercePlatform){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateCommercePlatform(commercePlatform));
    }

    public OrderStatusExpression<T, U, OrderStatus> getOrderStatus(){
       return new OrderStatusExpression(loaded("order_status", CustomerOrder::getOrderStatus));
    }

    public CustomerOrderExpression<T, U, U> updateOrderStatusToDraft(){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateOrderStatusToDraft());
    }
    public CustomerOrderExpression<T, U, U> updateOrderStatusToConfirmed(){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateOrderStatusToConfirmed());
    }
    public CustomerOrderExpression<T, U, U> updateOrderStatusToCancelled(){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateOrderStatusToCancelled());
    }

    public Expression<T, String> getOrderNumber(){
       return loaded("order_number", CustomerOrder::getOrderNumber);
    }
    public CustomerOrderExpression<T, U, U> updateOrderNumber(String orderNumber){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateOrderNumber(orderNumber));
    }

    public Expression<T, String> getBuyerReference(){
       return loaded("buyer_reference", CustomerOrder::getBuyerReference);
    }
    public CustomerOrderExpression<T, U, U> updateBuyerReference(String buyerReference){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateBuyerReference(buyerReference));
    }

    public Expression<T, String> getCurrencyCode(){
       return loaded("currency_code", CustomerOrder::getCurrencyCode);
    }
    public CustomerOrderExpression<T, U, U> updateCurrencyCode(String currencyCode){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateCurrencyCode(currencyCode));
    }

    public Expression<T, Integer> getTotalMinor(){
       return loaded("total_minor", CustomerOrder::getTotalMinor);
    }
    public CustomerOrderExpression<T, U, U> updateTotalMinor(Integer totalMinor){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateTotalMinor(totalMinor));
    }

    public Expression<T, String> getOrderNote(){
       return loaded("order_note", CustomerOrder::getOrderNote);
    }
    public CustomerOrderExpression<T, U, U> updateOrderNote(String orderNote){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateOrderNote(orderNote));
    }

    public Expression<T, LocalDateTime> getCreateTime(){
       return loaded("create_time", CustomerOrder::getCreateTime);
    }
    public CustomerOrderExpression<T, U, U> updateCreateTime(LocalDateTime createTime){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateCreateTime(createTime));
    }

    public Expression<T, LocalDateTime> getUpdateTime(){
       return loaded("update_time", CustomerOrder::getUpdateTime);
    }
    public CustomerOrderExpression<T, U, U> updateUpdateTime(LocalDateTime updateTime){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).updateUpdateTime(updateTime));
    }

    public OrderItemListExpression<T, U, OrderItem> getOrderItemList(){
        return new OrderItemListExpression(loaded("order_item_list", CustomerOrder::getOrderItemList));
    }
    public CustomerOrderExpression<T, U, U> addOrderItem(OrderItem orderItem){
       return new CustomerOrderExpression(this, $it ->  ((CustomerOrder)$it).addOrderItem(orderItem));
    }
}