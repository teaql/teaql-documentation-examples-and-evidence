
package com.example.orderworkflowservice.customerorder;

import com.example.orderworkflowservice.Constants;
import com.example.orderworkflowservice.commerceplatform.CommercePlatform;
import com.example.orderworkflowservice.orderitem.OrderItem;
import com.example.orderworkflowservice.orderstatus.OrderStatus;
import io.teaql.core.Audited;
import io.teaql.core.BaseEntity;
import io.teaql.core.EntityStatus;
import io.teaql.core.FieldLayout;
import io.teaql.core.FrameworkInternal;
import io.teaql.core.RemoteInput;
import io.teaql.core.SmartList;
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
public class CustomerOrder extends BaseEntity implements RemoteInput {
    public static String INTERNAL_TYPE = "CustomerOrder";

    // Framework metadata: complete fixed layout, independent of SQL/projection order.
    public static final String __TEAQL_FIELD_LAYOUT_REVISION = "e2838a62c471d6f88fd8e1b74c5b452ff3c7b87b2ca74ff33fcdf3e3651e2cfe";
    public static final java.util.Map<String, Integer> __TEAQL_FIXED_FIELD_INDEXES =
        java.util.Map.ofEntries(java.util.Map.entry("id", 0), java.util.Map.entry("commerce_platform", 1), java.util.Map.entry("order_status", 2), java.util.Map.entry("order_number", 3), java.util.Map.entry("buyer_reference", 4), java.util.Map.entry("currency_code", 5), java.util.Map.entry("total_minor", 6), java.util.Map.entry("order_note", 7), java.util.Map.entry("create_time", 8), java.util.Map.entry("update_time", 9), java.util.Map.entry("version", 10));
    public static final java.util.Map<String, java.util.List<String>> __TEAQL_FIXED_FIELD_MAPPINGS =
        java.util.Map.ofEntries(java.util.Map.entry("id", java.util.List.of("id", "id")), java.util.Map.entry("commerce_platform", java.util.List.of("commercePlatform", "commerce_platform")), java.util.Map.entry("order_status", java.util.List.of("orderStatus", "order_status")), java.util.Map.entry("order_number", java.util.List.of("orderNumber", "order_number")), java.util.Map.entry("buyer_reference", java.util.List.of("buyerReference", "buyer_reference")), java.util.Map.entry("currency_code", java.util.List.of("currencyCode", "currency_code")), java.util.Map.entry("total_minor", java.util.List.of("totalMinor", "total_minor")), java.util.Map.entry("order_note", java.util.List.of("orderNote", "order_note")), java.util.Map.entry("create_time", java.util.List.of("createTime", "create_time")), java.util.Map.entry("update_time", java.util.List.of("updateTime", "update_time")), java.util.Map.entry("version", java.util.List.of("version", "version")));
    public static final java.util.Set<String> __TEAQL_FIXED_RELATION_NAMES = java.util.Set.of(
        "order_item_list");
    public static final FieldLayout __TEAQL_FIELD_LAYOUT =
        FieldLayout.installGenerated(FieldLayout.generated(
            CustomerOrder.class, __TEAQL_FIELD_LAYOUT_REVISION,
            __TEAQL_FIXED_FIELD_INDEXES, __TEAQL_FIXED_FIELD_MAPPINGS, __TEAQL_FIXED_RELATION_NAMES));


    public static final String COMMERCE_PLATFORM_PROPERTY = "commerce_platform";
    public static final String ORDER_STATUS_PROPERTY = "order_status";
    public static final String ORDER_NUMBER_PROPERTY = "order_number";
    public static final String BUYER_REFERENCE_PROPERTY = "buyer_reference";
    public static final String CURRENCY_CODE_PROPERTY = "currency_code";
    public static final String TOTAL_MINOR_PROPERTY = "total_minor";
    public static final String ORDER_NOTE_PROPERTY = "order_note";
    public static final String CREATE_TIME_PROPERTY = "create_time";
    public static final String UPDATE_TIME_PROPERTY = "update_time";
    public static final String ORDER_ITEM_LIST_PROPERTY = "order_item_list";
    private CommercePlatform commercePlatform;

    private OrderStatus orderStatus;

    private String orderNumber;

    private String buyerReference;

    private String currencyCode;

    private Integer totalMinor;

    private String orderNote;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;

    private SmartList<OrderItem> orderItemList;

    public CommercePlatform getCommercePlatform(){
        return this.commercePlatform;
    }

    public OrderStatus getOrderStatus(){
        return this.orderStatus;
    }

    public String getOrderNumber(){
        return this.orderNumber;
    }

    public String getBuyerReference(){
        return this.buyerReference;
    }

    public String getCurrencyCode(){
        return this.currencyCode;
    }

    public Integer getTotalMinor(){
        return this.totalMinor;
    }

    public String getOrderNote(){
        return this.orderNote;
    }

    public LocalDateTime getCreateTime(){
        return this.createTime;
    }

    public LocalDateTime getUpdateTime(){
        return this.updateTime;
    }

    public SmartList<OrderItem> getOrderItemList(){
        return this.orderItemList;
    }
    public CustomerOrder updateCommercePlatform(CommercePlatform commercePlatform){
        if(Objects.equals(this.commercePlatform, commercePlatform)){
            return this;
        }
        handleUpdate(COMMERCE_PLATFORM_PROPERTY, getCommercePlatform(), commercePlatform);
        this.commercePlatform = commercePlatform;
        return this;
    }

    protected CustomerOrder updateOrderStatus(OrderStatus orderStatus){
        if(Objects.equals(this.orderStatus, orderStatus)){
            return this;
        }
        handleUpdate(ORDER_STATUS_PROPERTY, getOrderStatus(), orderStatus);
        this.orderStatus = orderStatus;
        return this;
    }

    public CustomerOrder updateOrderNumber(String orderNumber){
        orderNumber = (orderNumber == null ? null : orderNumber.trim());
        if(Objects.equals(this.orderNumber, orderNumber)){
            return this;
        }
        handleUpdate(ORDER_NUMBER_PROPERTY, getOrderNumber(), orderNumber);
        this.orderNumber = orderNumber;
        return this;
    }

    public CustomerOrder updateBuyerReference(String buyerReference){
        buyerReference = (buyerReference == null ? null : buyerReference.trim());
        if(Objects.equals(this.buyerReference, buyerReference)){
            return this;
        }
        handleUpdate(BUYER_REFERENCE_PROPERTY, getBuyerReference(), buyerReference);
        this.buyerReference = buyerReference;
        return this;
    }

    public CustomerOrder updateCurrencyCode(String currencyCode){
        currencyCode = (currencyCode == null ? null : currencyCode.trim());
        if(Objects.equals(this.currencyCode, currencyCode)){
            return this;
        }
        handleUpdate(CURRENCY_CODE_PROPERTY, getCurrencyCode(), currencyCode);
        this.currencyCode = currencyCode;
        return this;
    }

    public CustomerOrder updateTotalMinor(Integer totalMinor){
        if(Objects.equals(this.totalMinor, totalMinor)){
            return this;
        }
        handleUpdate(TOTAL_MINOR_PROPERTY, getTotalMinor(), totalMinor);
        this.totalMinor = totalMinor;
        return this;
    }

    public CustomerOrder updateOrderNote(String orderNote){
        orderNote = (orderNote == null ? null : orderNote.trim());
        if(Objects.equals(this.orderNote, orderNote)){
            return this;
        }
        handleUpdate(ORDER_NOTE_PROPERTY, getOrderNote(), orderNote);
        this.orderNote = orderNote;
        return this;
    }

    public CustomerOrder updateCreateTime(LocalDateTime createTime){
        if(Objects.equals(this.createTime, createTime)){
            return this;
        }
        handleUpdate(CREATE_TIME_PROPERTY, getCreateTime(), createTime);
        this.createTime = createTime;
        return this;
    }

    public CustomerOrder updateUpdateTime(LocalDateTime updateTime){
        if(Objects.equals(this.updateTime, updateTime)){
            return this;
        }
        handleUpdate(UPDATE_TIME_PROPERTY, getUpdateTime(), updateTime);
        this.updateTime = updateTime;
        return this;
    }

    public CustomerOrder addOrderItem(OrderItem orderItem){
        if (orderItem == null){
            return this;
        }

        if(null == this.orderItemList){
            this.orderItemList = new SmartList<>();
        }

        this.orderItemList.add(orderItem);
        orderItem.updateCustomerOrder(this);
        return this;
    }
    public boolean isOrderStatusDraft(){
        return Objects.equals(getOrderStatus(), Constants.ORDER_STATUS_DRAFT);
    }

    public CustomerOrder updateOrderStatusToDraft(){
        return updateOrderStatus(Constants.ORDER_STATUS_DRAFT);
    }
    public boolean isOrderStatusConfirmed(){
        return Objects.equals(getOrderStatus(), Constants.ORDER_STATUS_CONFIRMED);
    }

    public CustomerOrder updateOrderStatusToConfirmed(){
        return updateOrderStatus(Constants.ORDER_STATUS_CONFIRMED);
    }
    public boolean isOrderStatusCancelled(){
        return Objects.equals(getOrderStatus(), Constants.ORDER_STATUS_CANCELLED);
    }

    public CustomerOrder updateOrderStatusToCancelled(){
        return updateOrderStatus(Constants.ORDER_STATUS_CANCELLED);
    }

    public static CustomerOrder refer(Long id){
        CustomerOrder refer = new CustomerOrder();
        refer.__internalSet("id", id);
        refer.set$status(EntityStatus.REFER);
        return refer;
    }
    @Override
    public String typeName(){
        return INTERNAL_TYPE;
    }

    public CustomerOrder comment(String comment){
        this.setComment(comment);
        return this;
    }

    @Override
    @SuppressWarnings("unchecked")
    public Audited<CustomerOrder> auditAs(String action) {
        return new Audited<>(this, action);
    }

    // ===== Framework Internal: generated switch dispatch =====
    @Override
    @FrameworkInternal
    public void __internalSet(String property, Object value) {
        markPropertyLoaded(property);
        switch (property) {
            case "commerce_platform": this.commercePlatform = (CommercePlatform) value; break;

            case "order_status": this.orderStatus = (OrderStatus) value; break;

            case "order_number": this.orderNumber = (value == null ? null : ((String)value).trim()); break;

            case "buyer_reference": this.buyerReference = (value == null ? null : ((String)value).trim()); break;

            case "currency_code": this.currencyCode = (value == null ? null : ((String)value).trim()); break;

            case "total_minor": this.totalMinor = (Integer) value; break;

            case "order_note": this.orderNote = (value == null ? null : ((String)value).trim()); break;

            case "create_time": this.createTime = (LocalDateTime) value; break;

            case "update_time": this.updateTime = (LocalDateTime) value; break;

            case "order_item_list": this.orderItemList = (SmartList<OrderItem>) value; break;
            default: super.__internalSet(property, value);
        }
    }

    @Override
    @FrameworkInternal
    public Object __internalGet(String property) {
        switch (property) {
            case "commerce_platform": return this.commercePlatform;
            case "order_status": return this.orderStatus;
            case "order_number": return this.orderNumber;
            case "buyer_reference": return this.buyerReference;
            case "currency_code": return this.currencyCode;
            case "total_minor": return this.totalMinor;
            case "order_note": return this.orderNote;
            case "create_time": return this.createTime;
            case "update_time": return this.updateTime;
            case "order_item_list": return this.orderItemList;
            default: return super.__internalGet(property);
        }
    }

}