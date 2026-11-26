
package com.example.orderworkflowservice.orderitem;

import com.example.orderworkflowservice.customerorder.CustomerOrder;
import io.teaql.core.Audited;
import io.teaql.core.BaseEntity;
import io.teaql.core.EntityStatus;
import io.teaql.core.FieldLayout;
import io.teaql.core.FrameworkInternal;
import io.teaql.core.RemoteInput;
import java.time.LocalDateTime;
import java.util.Objects;

/**
 * [TEAQL AI WARNING]
 * TeaQL was explicitly designed to PREVENT AI hallucinations and random guessing.
 * DO NOT GUESS METHOD NAMES!
 * The methods listed below are the ONLY valid ways to interact with this entity.
 * If you encounter compilation errors (e.g., method not found), DO NOT guess another method name.
 * Read the method signatures in this file before proceeding.
 */
public class OrderItem extends BaseEntity implements RemoteInput {
    public static String INTERNAL_TYPE = "OrderItem";

    // Framework metadata: complete fixed layout, independent of SQL/projection order.
    public static final String __TEAQL_FIELD_LAYOUT_REVISION = "3576d973da9bbcc7fa2fef18c3cb5c453e38f37ae5c1d4153ed9066eb3358136";
    public static final java.util.Map<String, Integer> __TEAQL_FIXED_FIELD_INDEXES =
        java.util.Map.ofEntries(java.util.Map.entry("id", 0), java.util.Map.entry("customer_order", 1), java.util.Map.entry("sku_code", 2), java.util.Map.entry("product_name", 3), java.util.Map.entry("quantity", 4), java.util.Map.entry("unit_price_minor", 5), java.util.Map.entry("line_total_minor", 6), java.util.Map.entry("create_time", 7), java.util.Map.entry("update_time", 8), java.util.Map.entry("version", 9));
    public static final java.util.Map<String, java.util.List<String>> __TEAQL_FIXED_FIELD_MAPPINGS =
        java.util.Map.ofEntries(java.util.Map.entry("id", java.util.List.of("id", "id")), java.util.Map.entry("customer_order", java.util.List.of("customerOrder", "customer_order")), java.util.Map.entry("sku_code", java.util.List.of("skuCode", "sku_code")), java.util.Map.entry("product_name", java.util.List.of("productName", "product_name")), java.util.Map.entry("quantity", java.util.List.of("quantity", "quantity")), java.util.Map.entry("unit_price_minor", java.util.List.of("unitPriceMinor", "unit_price_minor")), java.util.Map.entry("line_total_minor", java.util.List.of("lineTotalMinor", "line_total_minor")), java.util.Map.entry("create_time", java.util.List.of("createTime", "create_time")), java.util.Map.entry("update_time", java.util.List.of("updateTime", "update_time")), java.util.Map.entry("version", java.util.List.of("version", "version")));
    public static final java.util.Set<String> __TEAQL_FIXED_RELATION_NAMES = java.util.Set.of(
);
    public static final FieldLayout __TEAQL_FIELD_LAYOUT =
        FieldLayout.installGenerated(FieldLayout.generated(
            OrderItem.class, __TEAQL_FIELD_LAYOUT_REVISION,
            __TEAQL_FIXED_FIELD_INDEXES, __TEAQL_FIXED_FIELD_MAPPINGS, __TEAQL_FIXED_RELATION_NAMES));


    public static final String CUSTOMER_ORDER_PROPERTY = "customer_order";
    public static final String SKU_CODE_PROPERTY = "sku_code";
    public static final String PRODUCT_NAME_PROPERTY = "product_name";
    public static final String QUANTITY_PROPERTY = "quantity";
    public static final String UNIT_PRICE_MINOR_PROPERTY = "unit_price_minor";
    public static final String LINE_TOTAL_MINOR_PROPERTY = "line_total_minor";
    public static final String CREATE_TIME_PROPERTY = "create_time";
    public static final String UPDATE_TIME_PROPERTY = "update_time";
    private CustomerOrder customerOrder;

    private String skuCode;

    private String productName;

    private Integer quantity;

    private Integer unitPriceMinor;

    private Integer lineTotalMinor;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;


    public CustomerOrder getCustomerOrder(){
        return this.customerOrder;
    }

    public String getSkuCode(){
        return this.skuCode;
    }

    public String getProductName(){
        return this.productName;
    }

    public Integer getQuantity(){
        return this.quantity;
    }

    public Integer getUnitPriceMinor(){
        return this.unitPriceMinor;
    }

    public Integer getLineTotalMinor(){
        return this.lineTotalMinor;
    }

    public LocalDateTime getCreateTime(){
        return this.createTime;
    }

    public LocalDateTime getUpdateTime(){
        return this.updateTime;
    }

    public OrderItem updateCustomerOrder(CustomerOrder customerOrder){
        if(Objects.equals(this.customerOrder, customerOrder)){
            return this;
        }
        handleUpdate(CUSTOMER_ORDER_PROPERTY, getCustomerOrder(), customerOrder);
        this.customerOrder = customerOrder;
        return this;
    }

    public OrderItem updateSkuCode(String skuCode){
        skuCode = (skuCode == null ? null : skuCode.trim());
        if(Objects.equals(this.skuCode, skuCode)){
            return this;
        }
        handleUpdate(SKU_CODE_PROPERTY, getSkuCode(), skuCode);
        this.skuCode = skuCode;
        return this;
    }

    public OrderItem updateProductName(String productName){
        productName = (productName == null ? null : productName.trim());
        if(Objects.equals(this.productName, productName)){
            return this;
        }
        handleUpdate(PRODUCT_NAME_PROPERTY, getProductName(), productName);
        this.productName = productName;
        return this;
    }

    public OrderItem updateQuantity(Integer quantity){
        if(Objects.equals(this.quantity, quantity)){
            return this;
        }
        handleUpdate(QUANTITY_PROPERTY, getQuantity(), quantity);
        this.quantity = quantity;
        return this;
    }

    public OrderItem updateUnitPriceMinor(Integer unitPriceMinor){
        if(Objects.equals(this.unitPriceMinor, unitPriceMinor)){
            return this;
        }
        handleUpdate(UNIT_PRICE_MINOR_PROPERTY, getUnitPriceMinor(), unitPriceMinor);
        this.unitPriceMinor = unitPriceMinor;
        return this;
    }

    public OrderItem updateLineTotalMinor(Integer lineTotalMinor){
        if(Objects.equals(this.lineTotalMinor, lineTotalMinor)){
            return this;
        }
        handleUpdate(LINE_TOTAL_MINOR_PROPERTY, getLineTotalMinor(), lineTotalMinor);
        this.lineTotalMinor = lineTotalMinor;
        return this;
    }

    public OrderItem updateCreateTime(LocalDateTime createTime){
        if(Objects.equals(this.createTime, createTime)){
            return this;
        }
        handleUpdate(CREATE_TIME_PROPERTY, getCreateTime(), createTime);
        this.createTime = createTime;
        return this;
    }

    public OrderItem updateUpdateTime(LocalDateTime updateTime){
        if(Objects.equals(this.updateTime, updateTime)){
            return this;
        }
        handleUpdate(UPDATE_TIME_PROPERTY, getUpdateTime(), updateTime);
        this.updateTime = updateTime;
        return this;
    }


    public static OrderItem refer(Long id){
        OrderItem refer = new OrderItem();
        refer.__internalSet("id", id);
        refer.set$status(EntityStatus.REFER);
        return refer;
    }
    @Override
    public String typeName(){
        return INTERNAL_TYPE;
    }

    public OrderItem comment(String comment){
        this.setComment(comment);
        return this;
    }

    @Override
    @SuppressWarnings("unchecked")
    public Audited<OrderItem> auditAs(String action) {
        return new Audited<>(this, action);
    }

    // ===== Framework Internal: generated switch dispatch =====
    @Override
    @FrameworkInternal
    public void __internalSet(String property, Object value) {
        markPropertyLoaded(property);
        switch (property) {
            case "customer_order": this.customerOrder = (CustomerOrder) value; break;

            case "sku_code": this.skuCode = (value == null ? null : ((String)value).trim()); break;

            case "product_name": this.productName = (value == null ? null : ((String)value).trim()); break;

            case "quantity": this.quantity = (Integer) value; break;

            case "unit_price_minor": this.unitPriceMinor = (Integer) value; break;

            case "line_total_minor": this.lineTotalMinor = (Integer) value; break;

            case "create_time": this.createTime = (LocalDateTime) value; break;

            case "update_time": this.updateTime = (LocalDateTime) value; break;

            default: super.__internalSet(property, value);
        }
    }

    @Override
    @FrameworkInternal
    public Object __internalGet(String property) {
        switch (property) {
            case "customer_order": return this.customerOrder;
            case "sku_code": return this.skuCode;
            case "product_name": return this.productName;
            case "quantity": return this.quantity;
            case "unit_price_minor": return this.unitPriceMinor;
            case "line_total_minor": return this.lineTotalMinor;
            case "create_time": return this.createTime;
            case "update_time": return this.updateTime;
            default: return super.__internalGet(property);
        }
    }

}