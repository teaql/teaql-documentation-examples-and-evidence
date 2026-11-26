
package com.example.orderworkflowservice.orderitem;

import com.example.orderworkflowservice.customerorder.CustomerOrder;
import com.example.orderworkflowservice.customerorder.CustomerOrderExpression;
import io.teaql.core.UserContext;
import io.teaql.core.value.BaseEntityExpression;
import io.teaql.core.value.Expression;
import io.teaql.core.value.ExpressionAdaptor;
import java.time.LocalDateTime;
import java.util.function.Function;

public class OrderItemExpression<T, E, U extends OrderItem> extends ExpressionAdaptor<T, E, U> implements BaseEntityExpression<T, U> {
    public OrderItemExpression(Expression<T, U> expression){
        super(expression);
    }

    public OrderItemExpression(Expression<T, E> expression, Function<E, U> function){
        super(expression, function);
    }

     public OrderItemExpression<T, U, U> updateId(Long id){
        return new OrderItemExpression(this, $it -> {((OrderItem)$it).__internalSet("id", id); return this;});
     }

     public OrderItemExpression<T, U, U> save(UserContext userContext){
        return new OrderItemExpression(this, $it -> ((OrderItem)$it).auditAs("Saved by Expression").save(userContext));
     }

     public OrderItemExpression<T, U, U> save(String intent, UserContext userContext){
        return new OrderItemExpression(this, $it -> ((OrderItem)$it).auditAs(intent).save(userContext));
     }

     public boolean isNull() {
        return resolve() == null;
     }


    public CustomerOrderExpression<T, U, CustomerOrder> getCustomerOrder(){
       return new CustomerOrderExpression(loaded("customer_order", OrderItem::getCustomerOrder));
    }

    public OrderItemExpression<T, U, U> updateCustomerOrder(CustomerOrder customerOrder){
       return new OrderItemExpression(this, $it ->  ((OrderItem)$it).updateCustomerOrder(customerOrder));
    }

    public Expression<T, String> getSkuCode(){
       return loaded("sku_code", OrderItem::getSkuCode);
    }
    public OrderItemExpression<T, U, U> updateSkuCode(String skuCode){
       return new OrderItemExpression(this, $it ->  ((OrderItem)$it).updateSkuCode(skuCode));
    }

    public Expression<T, String> getProductName(){
       return loaded("product_name", OrderItem::getProductName);
    }
    public OrderItemExpression<T, U, U> updateProductName(String productName){
       return new OrderItemExpression(this, $it ->  ((OrderItem)$it).updateProductName(productName));
    }

    public Expression<T, Integer> getQuantity(){
       return loaded("quantity", OrderItem::getQuantity);
    }
    public OrderItemExpression<T, U, U> updateQuantity(Integer quantity){
       return new OrderItemExpression(this, $it ->  ((OrderItem)$it).updateQuantity(quantity));
    }

    public Expression<T, Integer> getUnitPriceMinor(){
       return loaded("unit_price_minor", OrderItem::getUnitPriceMinor);
    }
    public OrderItemExpression<T, U, U> updateUnitPriceMinor(Integer unitPriceMinor){
       return new OrderItemExpression(this, $it ->  ((OrderItem)$it).updateUnitPriceMinor(unitPriceMinor));
    }

    public Expression<T, Integer> getLineTotalMinor(){
       return loaded("line_total_minor", OrderItem::getLineTotalMinor);
    }
    public OrderItemExpression<T, U, U> updateLineTotalMinor(Integer lineTotalMinor){
       return new OrderItemExpression(this, $it ->  ((OrderItem)$it).updateLineTotalMinor(lineTotalMinor));
    }

    public Expression<T, LocalDateTime> getCreateTime(){
       return loaded("create_time", OrderItem::getCreateTime);
    }
    public OrderItemExpression<T, U, U> updateCreateTime(LocalDateTime createTime){
       return new OrderItemExpression(this, $it ->  ((OrderItem)$it).updateCreateTime(createTime));
    }

    public Expression<T, LocalDateTime> getUpdateTime(){
       return loaded("update_time", OrderItem::getUpdateTime);
    }
    public OrderItemExpression<T, U, U> updateUpdateTime(LocalDateTime updateTime){
       return new OrderItemExpression(this, $it ->  ((OrderItem)$it).updateUpdateTime(updateTime));
    }

}