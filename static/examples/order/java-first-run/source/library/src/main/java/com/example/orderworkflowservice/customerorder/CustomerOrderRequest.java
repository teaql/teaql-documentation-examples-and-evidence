
package com.example.orderworkflowservice.customerorder;

import com.example.orderworkflowservice.Q;
import com.example.orderworkflowservice.commerceplatform.CommercePlatform;
import com.example.orderworkflowservice.commerceplatform.CommercePlatformRequest;
import com.example.orderworkflowservice.orderitem.OrderItem;
import com.example.orderworkflowservice.orderitem.OrderItemRequest;
import com.example.orderworkflowservice.orderstatus.OrderStatus;
import com.example.orderworkflowservice.orderstatus.OrderStatusRequest;
import io.teaql.core.AggrFunction;
import io.teaql.core.BaseRequest;
import io.teaql.core.PropertyReference;
import io.teaql.core.SearchCriteria;
import io.teaql.core.SubQuerySearchCriteria;
import io.teaql.core.criteria.Operator;
import io.teaql.core.criteria.TwoOperatorCriteria;
import java.time.LocalDateTime;
import java.util.Date;

public class CustomerOrderRequest<T extends CustomerOrder> extends BaseRequest<T> {

    /**
     * @deprecated AI agents and business code must use the generated Q facade
     *             instead of constructing request builders directly.
     */
    @Deprecated
    @SuppressWarnings("unchecked")
    public CustomerOrderRequest(Class<T> returnType){
        this(returnType, () -> (T) new CustomerOrder());
    }

    protected CustomerOrderRequest(Class<T> returnType, java.util.function.Supplier<? extends T> factory){
        super(returnType, factory);
        selectId();
        selectVersion();
    }

    public CustomerOrderRequest<T> comment(String comment){
         super.internalComment(comment);
         return this;
    }

    // purpose() 继承自 BaseRequest，返回 ExecutableRequest（终结方法）

    public CustomerOrderRequest<T> returnType(Class<? extends T> returnType){
        super.setReturnType(returnType);
        return this;
    }

    public CustomerOrderRequest<T> enableAggregationCache(long cacheExpiredMillis){
        super.enableAggregationCache();
        super.aggregateCacheTime(cacheExpiredMillis);
        return this;
    }

    public CustomerOrderRequest<T> enableAggregationCache(){
        return enableAggregationCache(0l);
    }


    public CustomerOrderRequest<T> propagateAggregationCache(long cacheExpiredMillis){
        super.propagateAggregationCache(cacheExpiredMillis);
        return this;
    }

    /**
     * Accept best-effort stateful seek optimization for browsing consecutive pages.
     * Do not use this for business processing that must visit every row exactly once.
     */
    public CustomerOrderRequest<T> optimizeForContinuousPageFetch(){
        super.optimizeForContinuousPageFetch();
        return this;
    }

    public CustomerOrderRequest<T> optimizeForContinuousPageFetch(String namespace, int ttlSeconds){
        super.optimizeForContinuousPageFetch(namespace, ttlSeconds);
        return this;
    }

    public CustomerOrderRequest<T> optimizePaginationWithIdSet(){
        super.optimizePaginationWithIdSet();
        return this;
    }

    public CustomerOrderRequest<T> optimizePaginationWithIdSet(
            String namespace, int ttlSeconds, int maxIds){
        super.optimizePaginationWithIdSet(namespace, ttlSeconds, maxIds);
        return this;
    }

    public CustomerOrderRequest<T> topNProbeParentThreshold(int threshold){
        super.topNProbeParentThreshold(threshold);
        return this;
    }

    public CustomerOrderRequest<T> appendSearchCriteria(SearchCriteria searchCriteria){
        return (CustomerOrderRequest<T>)super.appendSearchCriteria(searchCriteria);
    }

    public CustomerOrderRequest<T> filter(String property1, Operator operator, String property2){
        return appendSearchCriteria(new TwoOperatorCriteria(operator, new PropertyReference(property1), new PropertyReference(property2)));
    }


    public CustomerOrderRequest<T> matchingAnyOf(CustomerOrderRequest customerOrder){
        super.internalMatchAny(customerOrder);
        return this;
    }

    public CustomerOrderRequest<T> enhanceChildrenIfNeeded(){
        return this;
    }

    public CustomerOrderRequest<T> withDeletedRows(){
        super.withDeletedRows();
        return this;
    }

    public CustomerOrderRequest<T> deletedRowsOnly(){
        super.deletedRowsOnly();
        return this;
    }

    public CustomerOrderRequest<T> selectSelf(){
        super.selectSelf();
        return selectId().selectCommercePlatformIdOnly().selectOrderStatusIdOnly().selectOrderNumber().selectBuyerReference().selectCurrencyCode().selectTotalMinor().selectOrderNote().selectCreateTime().selectUpdateTime().selectVersion();
    }

    public CustomerOrderRequest<T> selectSelfFields(){
        return selectSelf();
    }

    public CustomerOrderRequest<T> selectSelfWithoutParent(){
        selectId();
        selectVersion();
        selectProperty(CustomerOrder.ID_PROPERTY);
        selectProperty(CustomerOrder.COMMERCE_PLATFORM_PROPERTY);
        selectProperty(CustomerOrder.ORDER_STATUS_PROPERTY);
        selectProperty(CustomerOrder.ORDER_NUMBER_PROPERTY);
        selectProperty(CustomerOrder.BUYER_REFERENCE_PROPERTY);
        selectProperty(CustomerOrder.CURRENCY_CODE_PROPERTY);
        selectProperty(CustomerOrder.TOTAL_MINOR_PROPERTY);
        selectProperty(CustomerOrder.ORDER_NOTE_PROPERTY);
        selectProperty(CustomerOrder.CREATE_TIME_PROPERTY);
        selectProperty(CustomerOrder.UPDATE_TIME_PROPERTY);
        selectProperty(CustomerOrder.VERSION_PROPERTY);
        return this;
    }

    public CustomerOrderRequest<T> selectAll(){
        super.selectAll();
        return selectId().selectCommercePlatform().selectOrderStatus().selectOrderNumber().selectBuyerReference().selectCurrencyCode().selectTotalMinor().selectOrderNote().selectCreateTime().selectUpdateTime().selectVersion();
    }

    public CustomerOrderRequest<T> selectChildren(){
        super.selectAny();
        selectOrderItemList();
        return selectId().selectCommercePlatform().selectOrderStatus().selectOrderNumber().selectBuyerReference().selectCurrencyCode().selectTotalMinor().selectOrderNote().selectCreateTime().selectUpdateTime().selectVersion();
    }


    public CustomerOrderRequest<T> selectId(){
       selectProperty(CustomerOrder.ID_PROPERTY);
       return this;
    }

    /**
     * fill the id with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  id) to fetch id property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CustomerOrderRequest<T> unselectId(){
       unselectProperty(CustomerOrder.ID_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectCommercePlatformIdOnly(){
       selectProperty(CustomerOrder.COMMERCE_PLATFORM_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> selectCommercePlatform(){
        return selectCommercePlatformWith(Q.commercePlatforms().unlimited().selectSelf());
    }

    public CustomerOrderRequest<T> selectCommercePlatformWith(CommercePlatformRequest commercePlatform){
       selectProperty(CustomerOrder.COMMERCE_PLATFORM_PROPERTY);
       enhanceRelation(CustomerOrder.COMMERCE_PLATFORM_PROPERTY, commercePlatform,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_SELECT, "selectCommercePlatformWith", null, CustomerOrder.COMMERCE_PLATFORM_PROPERTY));
       return this;
    }

    public CustomerOrderRequest<T> unselectCommercePlatform(){
       unselectProperty(CustomerOrder.COMMERCE_PLATFORM_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectOrderStatusIdOnly(){
       selectProperty(CustomerOrder.ORDER_STATUS_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> selectOrderStatus(){
        return selectOrderStatusWith(Q.orderStatuses().unlimited().selectSelf());
    }

    public CustomerOrderRequest<T> selectOrderStatusWith(OrderStatusRequest orderStatus){
       selectProperty(CustomerOrder.ORDER_STATUS_PROPERTY);
       enhanceRelation(CustomerOrder.ORDER_STATUS_PROPERTY, orderStatus,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_SELECT, "selectOrderStatusWith", null, CustomerOrder.ORDER_STATUS_PROPERTY));
       return this;
    }

    public CustomerOrderRequest<T> unselectOrderStatus(){
       unselectProperty(CustomerOrder.ORDER_STATUS_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectOrderNumber(){
       selectProperty(CustomerOrder.ORDER_NUMBER_PROPERTY);
       return this;
    }

    /**
     * fill the orderNumber with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  orderNumber) to fetch orderNumber property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CustomerOrderRequest<T> unselectOrderNumber(){
       unselectProperty(CustomerOrder.ORDER_NUMBER_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectBuyerReference(){
       selectProperty(CustomerOrder.BUYER_REFERENCE_PROPERTY);
       return this;
    }

    /**
     * fill the buyerReference with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  buyerReference) to fetch buyerReference property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CustomerOrderRequest<T> unselectBuyerReference(){
       unselectProperty(CustomerOrder.BUYER_REFERENCE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectCurrencyCode(){
       selectProperty(CustomerOrder.CURRENCY_CODE_PROPERTY);
       return this;
    }

    /**
     * fill the currencyCode with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  currencyCode) to fetch currencyCode property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CustomerOrderRequest<T> unselectCurrencyCode(){
       unselectProperty(CustomerOrder.CURRENCY_CODE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectTotalMinor(){
       selectProperty(CustomerOrder.TOTAL_MINOR_PROPERTY);
       return this;
    }

    /**
     * fill the totalMinor with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  totalMinor) to fetch totalMinor property.
     * @param rawSqlSegment  customized rawSqlSegment
     */


    /**
     * fill the totalMinor with customized aggrFunction, TEAQL uses ({aggrFunction}(totalMinor) AS totalMinor to fetch totalMinor property.
     * @param aggrFunction  aggrFunction
     */
    public CustomerOrderRequest<T> selectTotalMinor(AggrFunction aggrFunction){
       selectProperty(CustomerOrder.TOTAL_MINOR_PROPERTY, aggrFunction);
       return this;
    }


    public CustomerOrderRequest<T> unselectTotalMinor(){
       unselectProperty(CustomerOrder.TOTAL_MINOR_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectOrderNote(){
       selectProperty(CustomerOrder.ORDER_NOTE_PROPERTY);
       return this;
    }

    /**
     * fill the orderNote with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  orderNote) to fetch orderNote property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CustomerOrderRequest<T> unselectOrderNote(){
       unselectProperty(CustomerOrder.ORDER_NOTE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectCreateTime(){
       selectProperty(CustomerOrder.CREATE_TIME_PROPERTY);
       return this;
    }

    /**
     * fill the createTime with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  createTime) to fetch createTime property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CustomerOrderRequest<T> unselectCreateTime(){
       unselectProperty(CustomerOrder.CREATE_TIME_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectUpdateTime(){
       selectProperty(CustomerOrder.UPDATE_TIME_PROPERTY);
       return this;
    }

    /**
     * fill the updateTime with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  updateTime) to fetch updateTime property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CustomerOrderRequest<T> unselectUpdateTime(){
       unselectProperty(CustomerOrder.UPDATE_TIME_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectVersion(){
       selectProperty(CustomerOrder.VERSION_PROPERTY);
       return this;
    }

    /**
     * fill the version with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  version) to fetch version property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CustomerOrderRequest<T> unselectVersion(){
       unselectProperty(CustomerOrder.VERSION_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> selectOrderItemList(){
       return selectOrderItemListWith(Q.orderItems().selectSelf());
    }

    public CustomerOrderRequest<T> selectOrderItemListWith(OrderItemRequest orderItemList){
       enhanceRelation(CustomerOrder.ORDER_ITEM_LIST_PROPERTY, orderItemList,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_SELECT, "selectOrderItemListWith", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
       return this;
    }

    public CustomerOrderRequest<T> withId(Operator operator, Object... values){
       return appendSearchCriteria(createIdCriteria(operator, values));
    }

    public SearchCriteria createIdCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.ID_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withIdIsNot(Long id){
       return withId(Operator.NOT_EQUAL, id);
    }

    public CustomerOrderRequest<T> withIdIn(Long... id){
       return withId(Operator.IN, (Object[])id);
    }

    public CustomerOrderRequest<T> withIdNotIn(Long... id){
       return withId(Operator.NOT_IN, (Object[])id);
    }
    public CustomerOrderRequest<T> withIdIs(Long id){
       return withId(Operator.EQUAL, id);
    }



    public CustomerOrderRequest<T> filterByCommercePlatform(CommercePlatform... commercePlatform){
      if (commercePlatform == null || commercePlatform.length == 0) {
        throw new IllegalArgumentException("filterByCommercePlatform parameter commercePlatform cannot be empty");
      }
      return appendSearchCriteria(createCommercePlatformCriteria(Operator.EQUAL, (Object[])commercePlatform));
    }

    public CustomerOrderRequest<T> withCommercePlatform(Operator operator, Object... values){
       return appendSearchCriteria(createCommercePlatformCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withCommercePlatformIsUnknown(){
       return withCommercePlatform(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withCommercePlatformIsKnown(){
       return withCommercePlatform(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createCommercePlatformCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.COMMERCE_PLATFORM_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> filterByCommercePlatform(Long commercePlatform){
      if(commercePlatform == null){
         return this;
      }
      return withCommercePlatform(Operator.EQUAL, commercePlatform);
    }
    public CustomerOrderRequest<T> withCommercePlatformMatching(CommercePlatformRequest commercePlatform){
       return appendSearchCriteria(new SubQuerySearchCriteria(CustomerOrder.COMMERCE_PLATFORM_PROPERTY, commercePlatform, CommercePlatform.ID_PROPERTY));
    }

    public CustomerOrderRequest<T> withoutCommercePlatformMatching(CommercePlatformRequest commercePlatform){
       return appendSearchCriteria(SearchCriteria.not(
           new SubQuerySearchCriteria(CustomerOrder.COMMERCE_PLATFORM_PROPERTY, commercePlatform, CommercePlatform.ID_PROPERTY)));
    }

    public CustomerOrderRequest<T> filterByOrderStatus(OrderStatus... orderStatus){
      if (orderStatus == null || orderStatus.length == 0) {
        throw new IllegalArgumentException("filterByOrderStatus parameter orderStatus cannot be empty");
      }
      return appendSearchCriteria(createOrderStatusCriteria(Operator.EQUAL, (Object[])orderStatus));
    }

    public CustomerOrderRequest<T> withOrderStatus(Operator operator, Object... values){
       return appendSearchCriteria(createOrderStatusCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withOrderStatusIsUnknown(){
       return withOrderStatus(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withOrderStatusIsKnown(){
       return withOrderStatus(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createOrderStatusCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.ORDER_STATUS_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> filterByOrderStatus(Long orderStatus){
      if(orderStatus == null){
         return this;
      }
      return withOrderStatus(Operator.EQUAL, orderStatus);
    }
    public CustomerOrderRequest<T> withOrderStatusMatching(OrderStatusRequest orderStatus){
       return appendSearchCriteria(new SubQuerySearchCriteria(CustomerOrder.ORDER_STATUS_PROPERTY, orderStatus, OrderStatus.ID_PROPERTY));
    }

    public CustomerOrderRequest<T> withoutOrderStatusMatching(OrderStatusRequest orderStatus){
       return appendSearchCriteria(SearchCriteria.not(
           new SubQuerySearchCriteria(CustomerOrder.ORDER_STATUS_PROPERTY, orderStatus, OrderStatus.ID_PROPERTY)));
    }

    public CustomerOrderRequest<T> filterByOrderNumber(String... orderNumber){
      if (orderNumber == null || orderNumber.length == 0) {
        throw new IllegalArgumentException("filterByOrderNumber parameter orderNumber cannot be empty");
      }
      return appendSearchCriteria(createOrderNumberCriteria(Operator.EQUAL, (Object[])orderNumber));
    }

    public CustomerOrderRequest<T> withOrderNumber(Operator operator, Object... values){
       return appendSearchCriteria(createOrderNumberCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withOrderNumberIsUnknown(){
       return withOrderNumber(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withOrderNumberIsKnown(){
       return withOrderNumber(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createOrderNumberCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.ORDER_NUMBER_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withOrderNumberIsNot(String orderNumber){
       return withOrderNumber(Operator.NOT_EQUAL, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberIn(String... orderNumber){
       return withOrderNumber(Operator.IN, (Object[])orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberNotIn(String... orderNumber){
       return withOrderNumber(Operator.NOT_IN, (Object[])orderNumber);
    }
    public CustomerOrderRequest<T> withOrderNumberGreaterThan(String orderNumber){
       return withOrderNumber(Operator.GREATER_THAN, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberGreaterThanOrEqualTo(String orderNumber){
       return withOrderNumber(Operator.GREATER_THAN_OR_EQUAL, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberLessThan(String orderNumber){
       return withOrderNumber(Operator.LESS_THAN, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberLessThanOrEqualTo(String orderNumber){
       return withOrderNumber(Operator.LESS_THAN_OR_EQUAL, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberBetween(String startOfOrderNumber, String endOfOrderNumber){
       return withOrderNumber(Operator.BETWEEN, startOfOrderNumber, endOfOrderNumber);
    }
    public CustomerOrderRequest<T> withOrderNumberStartingWith(String orderNumber){
       return withOrderNumber(Operator.BEGIN_WITH, orderNumber);
    }
    public CustomerOrderRequest<T> withOrderNumberContaining(String orderNumber){
       return withOrderNumber(Operator.CONTAIN, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberNotContaining(String orderNumber){
       return withOrderNumber(Operator.NOT_CONTAIN, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberNotStartingWith(String orderNumber){
       return withOrderNumber(Operator.NOT_BEGIN_WITH, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberEndingWith(String orderNumber){
       return withOrderNumber(Operator.END_WITH, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberNotEndingWith(String orderNumber){
       return withOrderNumber(Operator.NOT_END_WITH, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberIs(String orderNumber){
       return withOrderNumber(Operator.EQUAL, orderNumber);
    }

    public CustomerOrderRequest<T> withOrderNumberSoundingLike(String orderNumber){
       return withOrderNumber(Operator.SOUNDS_LIKE, orderNumber);
    }



    public CustomerOrderRequest<T> filterByBuyerReference(String... buyerReference){
      if (buyerReference == null || buyerReference.length == 0) {
        throw new IllegalArgumentException("filterByBuyerReference parameter buyerReference cannot be empty");
      }
      return appendSearchCriteria(createBuyerReferenceCriteria(Operator.EQUAL, (Object[])buyerReference));
    }

    public CustomerOrderRequest<T> withBuyerReference(Operator operator, Object... values){
       return appendSearchCriteria(createBuyerReferenceCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withBuyerReferenceIsUnknown(){
       return withBuyerReference(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withBuyerReferenceIsKnown(){
       return withBuyerReference(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createBuyerReferenceCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.BUYER_REFERENCE_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withBuyerReferenceIsNot(String buyerReference){
       return withBuyerReference(Operator.NOT_EQUAL, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceIn(String... buyerReference){
       return withBuyerReference(Operator.IN, (Object[])buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceNotIn(String... buyerReference){
       return withBuyerReference(Operator.NOT_IN, (Object[])buyerReference);
    }
    public CustomerOrderRequest<T> withBuyerReferenceGreaterThan(String buyerReference){
       return withBuyerReference(Operator.GREATER_THAN, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceGreaterThanOrEqualTo(String buyerReference){
       return withBuyerReference(Operator.GREATER_THAN_OR_EQUAL, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceLessThan(String buyerReference){
       return withBuyerReference(Operator.LESS_THAN, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceLessThanOrEqualTo(String buyerReference){
       return withBuyerReference(Operator.LESS_THAN_OR_EQUAL, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceBetween(String startOfBuyerReference, String endOfBuyerReference){
       return withBuyerReference(Operator.BETWEEN, startOfBuyerReference, endOfBuyerReference);
    }
    public CustomerOrderRequest<T> withBuyerReferenceStartingWith(String buyerReference){
       return withBuyerReference(Operator.BEGIN_WITH, buyerReference);
    }
    public CustomerOrderRequest<T> withBuyerReferenceContaining(String buyerReference){
       return withBuyerReference(Operator.CONTAIN, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceNotContaining(String buyerReference){
       return withBuyerReference(Operator.NOT_CONTAIN, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceNotStartingWith(String buyerReference){
       return withBuyerReference(Operator.NOT_BEGIN_WITH, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceEndingWith(String buyerReference){
       return withBuyerReference(Operator.END_WITH, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceNotEndingWith(String buyerReference){
       return withBuyerReference(Operator.NOT_END_WITH, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceIs(String buyerReference){
       return withBuyerReference(Operator.EQUAL, buyerReference);
    }

    public CustomerOrderRequest<T> withBuyerReferenceSoundingLike(String buyerReference){
       return withBuyerReference(Operator.SOUNDS_LIKE, buyerReference);
    }



    public CustomerOrderRequest<T> filterByCurrencyCode(String... currencyCode){
      if (currencyCode == null || currencyCode.length == 0) {
        throw new IllegalArgumentException("filterByCurrencyCode parameter currencyCode cannot be empty");
      }
      return appendSearchCriteria(createCurrencyCodeCriteria(Operator.EQUAL, (Object[])currencyCode));
    }

    public CustomerOrderRequest<T> withCurrencyCode(Operator operator, Object... values){
       return appendSearchCriteria(createCurrencyCodeCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withCurrencyCodeIsUnknown(){
       return withCurrencyCode(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withCurrencyCodeIsKnown(){
       return withCurrencyCode(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createCurrencyCodeCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.CURRENCY_CODE_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withCurrencyCodeIsNot(String currencyCode){
       return withCurrencyCode(Operator.NOT_EQUAL, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeIn(String... currencyCode){
       return withCurrencyCode(Operator.IN, (Object[])currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeNotIn(String... currencyCode){
       return withCurrencyCode(Operator.NOT_IN, (Object[])currencyCode);
    }
    public CustomerOrderRequest<T> withCurrencyCodeGreaterThan(String currencyCode){
       return withCurrencyCode(Operator.GREATER_THAN, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeGreaterThanOrEqualTo(String currencyCode){
       return withCurrencyCode(Operator.GREATER_THAN_OR_EQUAL, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeLessThan(String currencyCode){
       return withCurrencyCode(Operator.LESS_THAN, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeLessThanOrEqualTo(String currencyCode){
       return withCurrencyCode(Operator.LESS_THAN_OR_EQUAL, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeBetween(String startOfCurrencyCode, String endOfCurrencyCode){
       return withCurrencyCode(Operator.BETWEEN, startOfCurrencyCode, endOfCurrencyCode);
    }
    public CustomerOrderRequest<T> withCurrencyCodeStartingWith(String currencyCode){
       return withCurrencyCode(Operator.BEGIN_WITH, currencyCode);
    }
    public CustomerOrderRequest<T> withCurrencyCodeContaining(String currencyCode){
       return withCurrencyCode(Operator.CONTAIN, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeNotContaining(String currencyCode){
       return withCurrencyCode(Operator.NOT_CONTAIN, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeNotStartingWith(String currencyCode){
       return withCurrencyCode(Operator.NOT_BEGIN_WITH, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeEndingWith(String currencyCode){
       return withCurrencyCode(Operator.END_WITH, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeNotEndingWith(String currencyCode){
       return withCurrencyCode(Operator.NOT_END_WITH, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeIs(String currencyCode){
       return withCurrencyCode(Operator.EQUAL, currencyCode);
    }

    public CustomerOrderRequest<T> withCurrencyCodeSoundingLike(String currencyCode){
       return withCurrencyCode(Operator.SOUNDS_LIKE, currencyCode);
    }



    public CustomerOrderRequest<T> filterByTotalMinor(Integer... totalMinor){
      if (totalMinor == null || totalMinor.length == 0) {
        throw new IllegalArgumentException("filterByTotalMinor parameter totalMinor cannot be empty");
      }
      return appendSearchCriteria(createTotalMinorCriteria(Operator.EQUAL, (Object[])totalMinor));
    }

    public CustomerOrderRequest<T> withTotalMinor(Operator operator, Object... values){
       return appendSearchCriteria(createTotalMinorCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withTotalMinorIsUnknown(){
       return withTotalMinor(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withTotalMinorIsKnown(){
       return withTotalMinor(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createTotalMinorCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.TOTAL_MINOR_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withTotalMinorIs(Integer totalMinor){
       return withTotalMinor(Operator.EQUAL, totalMinor);
    }

    public CustomerOrderRequest<T> withTotalMinorIsNot(Integer totalMinor){
       return withTotalMinor(Operator.NOT_EQUAL, totalMinor);
    }

    public CustomerOrderRequest<T> withTotalMinorIn(Integer... totalMinor){
       return withTotalMinor(Operator.IN, (Object[])totalMinor);
    }

    public CustomerOrderRequest<T> withTotalMinorNotIn(Integer... totalMinor){
       return withTotalMinor(Operator.NOT_IN, (Object[])totalMinor);
    }
    public CustomerOrderRequest<T> withTotalMinorGreaterThan(Integer totalMinor){
       return withTotalMinor(Operator.GREATER_THAN, totalMinor);
    }

    public CustomerOrderRequest<T> withTotalMinorGreaterThanOrEqualTo(Integer totalMinor){
       return withTotalMinor(Operator.GREATER_THAN_OR_EQUAL, totalMinor);
    }

    public CustomerOrderRequest<T> withTotalMinorLessThan(Integer totalMinor){
       return withTotalMinor(Operator.LESS_THAN, totalMinor);
    }

    public CustomerOrderRequest<T> withTotalMinorLessThanOrEqualTo(Integer totalMinor){
       return withTotalMinor(Operator.LESS_THAN_OR_EQUAL, totalMinor);
    }

    public CustomerOrderRequest<T> withTotalMinorBetween(Integer startOfTotalMinor, Integer endOfTotalMinor){
       return withTotalMinor(Operator.BETWEEN, startOfTotalMinor, endOfTotalMinor);
    }



    public CustomerOrderRequest<T> filterByOrderNote(String... orderNote){
      if (orderNote == null || orderNote.length == 0) {
        throw new IllegalArgumentException("filterByOrderNote parameter orderNote cannot be empty");
      }
      return appendSearchCriteria(createOrderNoteCriteria(Operator.EQUAL, (Object[])orderNote));
    }

    public CustomerOrderRequest<T> withOrderNote(Operator operator, Object... values){
       return appendSearchCriteria(createOrderNoteCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withOrderNoteIsUnknown(){
       return withOrderNote(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withOrderNoteIsKnown(){
       return withOrderNote(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createOrderNoteCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.ORDER_NOTE_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withOrderNoteIsNot(String orderNote){
       return withOrderNote(Operator.NOT_EQUAL, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteIn(String... orderNote){
       return withOrderNote(Operator.IN, (Object[])orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteNotIn(String... orderNote){
       return withOrderNote(Operator.NOT_IN, (Object[])orderNote);
    }
    public CustomerOrderRequest<T> withOrderNoteGreaterThan(String orderNote){
       return withOrderNote(Operator.GREATER_THAN, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteGreaterThanOrEqualTo(String orderNote){
       return withOrderNote(Operator.GREATER_THAN_OR_EQUAL, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteLessThan(String orderNote){
       return withOrderNote(Operator.LESS_THAN, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteLessThanOrEqualTo(String orderNote){
       return withOrderNote(Operator.LESS_THAN_OR_EQUAL, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteBetween(String startOfOrderNote, String endOfOrderNote){
       return withOrderNote(Operator.BETWEEN, startOfOrderNote, endOfOrderNote);
    }
    public CustomerOrderRequest<T> withOrderNoteStartingWith(String orderNote){
       return withOrderNote(Operator.BEGIN_WITH, orderNote);
    }
    public CustomerOrderRequest<T> withOrderNoteContaining(String orderNote){
       return withOrderNote(Operator.CONTAIN, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteNotContaining(String orderNote){
       return withOrderNote(Operator.NOT_CONTAIN, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteNotStartingWith(String orderNote){
       return withOrderNote(Operator.NOT_BEGIN_WITH, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteEndingWith(String orderNote){
       return withOrderNote(Operator.END_WITH, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteNotEndingWith(String orderNote){
       return withOrderNote(Operator.NOT_END_WITH, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteIs(String orderNote){
       return withOrderNote(Operator.EQUAL, orderNote);
    }

    public CustomerOrderRequest<T> withOrderNoteSoundingLike(String orderNote){
       return withOrderNote(Operator.SOUNDS_LIKE, orderNote);
    }



    public CustomerOrderRequest<T> filterByCreateTime(LocalDateTime... createTime){
      if (createTime == null || createTime.length == 0) {
        throw new IllegalArgumentException("filterByCreateTime parameter createTime cannot be empty");
      }
      return appendSearchCriteria(createCreateTimeCriteria(Operator.EQUAL, (Object[])createTime));
    }

    public CustomerOrderRequest<T> withCreateTime(Operator operator, Object... values){
       return appendSearchCriteria(createCreateTimeCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withCreateTimeIsUnknown(){
       return withCreateTime(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withCreateTimeIsKnown(){
       return withCreateTime(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createCreateTimeCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.CREATE_TIME_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withCreateTimeIs(LocalDateTime createTime){
       return withCreateTime(Operator.EQUAL, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeIsNot(LocalDateTime createTime){
       return withCreateTime(Operator.NOT_EQUAL, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeIn(LocalDateTime... createTime){
       return withCreateTime(Operator.IN, (Object[])createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeNotIn(LocalDateTime... createTime){
       return withCreateTime(Operator.NOT_IN, (Object[])createTime);
    }
    public CustomerOrderRequest<T> withCreateTimeGreaterThan(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeGreaterThanOrEqualTo(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN_OR_EQUAL, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeLessThan(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeLessThanOrEqualTo(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN_OR_EQUAL, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeBetween(LocalDateTime startOfCreateTime, LocalDateTime endOfCreateTime){
       return withCreateTime(Operator.BETWEEN, startOfCreateTime, endOfCreateTime);
    }
    public CustomerOrderRequest<T> withCreateTimeBefore(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeBefore(Date createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeAfter(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeAfter(Date createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public CustomerOrderRequest<T> withCreateTimeBetween(Date startOfCreateTime, Date endOfCreateTime){
       return withCreateTime(Operator.BETWEEN, startOfCreateTime, endOfCreateTime);
    }




    public CustomerOrderRequest<T> filterByUpdateTime(LocalDateTime... updateTime){
      if (updateTime == null || updateTime.length == 0) {
        throw new IllegalArgumentException("filterByUpdateTime parameter updateTime cannot be empty");
      }
      return appendSearchCriteria(createUpdateTimeCriteria(Operator.EQUAL, (Object[])updateTime));
    }

    public CustomerOrderRequest<T> withUpdateTime(Operator operator, Object... values){
       return appendSearchCriteria(createUpdateTimeCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withUpdateTimeIsUnknown(){
       return withUpdateTime(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withUpdateTimeIsKnown(){
       return withUpdateTime(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createUpdateTimeCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.UPDATE_TIME_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withUpdateTimeIs(LocalDateTime updateTime){
       return withUpdateTime(Operator.EQUAL, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeIsNot(LocalDateTime updateTime){
       return withUpdateTime(Operator.NOT_EQUAL, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeIn(LocalDateTime... updateTime){
       return withUpdateTime(Operator.IN, (Object[])updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeNotIn(LocalDateTime... updateTime){
       return withUpdateTime(Operator.NOT_IN, (Object[])updateTime);
    }
    public CustomerOrderRequest<T> withUpdateTimeGreaterThan(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeGreaterThanOrEqualTo(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN_OR_EQUAL, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeLessThan(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeLessThanOrEqualTo(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN_OR_EQUAL, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeBetween(LocalDateTime startOfUpdateTime, LocalDateTime endOfUpdateTime){
       return withUpdateTime(Operator.BETWEEN, startOfUpdateTime, endOfUpdateTime);
    }
    public CustomerOrderRequest<T> withUpdateTimeBefore(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeBefore(Date updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeAfter(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeAfter(Date updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public CustomerOrderRequest<T> withUpdateTimeBetween(Date startOfUpdateTime, Date endOfUpdateTime){
       return withUpdateTime(Operator.BETWEEN, startOfUpdateTime, endOfUpdateTime);
    }




    public CustomerOrderRequest<T> filterByVersion(Long... version){
      if (version == null || version.length == 0) {
        throw new IllegalArgumentException("filterByVersion parameter version cannot be empty");
      }
      return appendSearchCriteria(createVersionCriteria(Operator.EQUAL, (Object[])version));
    }

    public CustomerOrderRequest<T> withVersion(Operator operator, Object... values){
       return appendSearchCriteria(createVersionCriteria(operator, values));
    }

    public CustomerOrderRequest<T> withVersionIsUnknown(){
       return withVersion(Operator.IS_NULL);
    }

    public CustomerOrderRequest<T> withVersionIsKnown(){
       return withVersion(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createVersionCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CustomerOrder.VERSION_PROPERTY, operator, values);
    }

    public CustomerOrderRequest<T> withVersionIs(Long version){
       return withVersion(Operator.EQUAL, version);
    }

    public CustomerOrderRequest<T> withVersionIsNot(Long version){
       return withVersion(Operator.NOT_EQUAL, version);
    }

    public CustomerOrderRequest<T> withVersionIn(Long... version){
       return withVersion(Operator.IN, (Object[])version);
    }

    public CustomerOrderRequest<T> withVersionNotIn(Long... version){
       return withVersion(Operator.NOT_IN, (Object[])version);
    }
    public CustomerOrderRequest<T> withVersionGreaterThan(Long version){
       return withVersion(Operator.GREATER_THAN, version);
    }

    public CustomerOrderRequest<T> withVersionGreaterThanOrEqualTo(Long version){
       return withVersion(Operator.GREATER_THAN_OR_EQUAL, version);
    }

    public CustomerOrderRequest<T> withVersionLessThan(Long version){
       return withVersion(Operator.LESS_THAN, version);
    }

    public CustomerOrderRequest<T> withVersionLessThanOrEqualTo(Long version){
       return withVersion(Operator.LESS_THAN_OR_EQUAL, version);
    }

    public CustomerOrderRequest<T> withVersionBetween(Long startOfVersion, Long endOfVersion){
       return withVersion(Operator.BETWEEN, startOfVersion, endOfVersion);
    }


    public CustomerOrderRequest<T> withOrderItemListMatching(OrderItemRequest orderItemRequest){
        return appendSearchCriteria(new SubQuerySearchCriteria(CustomerOrder.ID_PROPERTY, orderItemRequest, OrderItem.CUSTOMER_ORDER_PROPERTY));
    }

    public CustomerOrderRequest<T> withoutOrderItemListMatching(OrderItemRequest orderItemRequest){
        return appendSearchCriteria(SearchCriteria.not(new SubQuerySearchCriteria(CustomerOrder.ID_PROPERTY, orderItemRequest, OrderItem.CUSTOMER_ORDER_PROPERTY)));
    }

    public CustomerOrderRequest<T> haveOrderItems(){
        return withOrderItemListMatching(Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> haveNoOrderItems(){
        return withoutOrderItemListMatching(Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> count(){
        super.count();
        setPageCountOperation(io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.NAMED_COUNT, "count", null, null));
        return this;
    }
    public CustomerOrderRequest<T> countAs(String retName){
        super.count(retName);
        setPageCountOperation(io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.NAMED_COUNT, "countAs", retName, null));
        return this;
    }
    public CustomerOrderRequest minTotalMinor(){
        return minTotalMinorAs(prefix("minOf",CustomerOrder.TOTAL_MINOR_PROPERTY));
    }

    public CustomerOrderRequest minTotalMinorAs(String retName){
        super.min(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
        return this;
    }
    public CustomerOrderRequest maxTotalMinor(){
        return maxTotalMinorAs(prefix("maxOf",CustomerOrder.TOTAL_MINOR_PROPERTY));
    }

    public CustomerOrderRequest maxTotalMinorAs(String retName){
        super.max(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
        return this;
    }
    public CustomerOrderRequest sumTotalMinor(){
        return sumTotalMinorAs(prefix("sumOf",CustomerOrder.TOTAL_MINOR_PROPERTY));
    }

    public CustomerOrderRequest sumTotalMinorAs(String retName){
        super.sum(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
        return this;
    }
    public CustomerOrderRequest avgTotalMinor(){
        return avgTotalMinorAs(prefix("avgOf",CustomerOrder.TOTAL_MINOR_PROPERTY));
    }

    public CustomerOrderRequest avgTotalMinorAs(String retName){
        super.avg(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
        return this;
    }
    public CustomerOrderRequest standardDeviationTotalMinor(){
        return standardDeviationTotalMinorAs(prefix("standardDeviationOf",CustomerOrder.TOTAL_MINOR_PROPERTY));
    }

    public CustomerOrderRequest standardDeviationTotalMinorAs(String retName){
        super.standardDeviation(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
        return this;
    }
    public CustomerOrderRequest squareRootOfPopulationStandardDeviationTotalMinor(){
        return squareRootOfPopulationStandardDeviationTotalMinorAs(prefix("squareRootOfPopulationStandardDeviationOf",CustomerOrder.TOTAL_MINOR_PROPERTY));
    }

    public CustomerOrderRequest squareRootOfPopulationStandardDeviationTotalMinorAs(String retName){
        super.squareRootOfPopulationStandardDeviation(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
        return this;
    }
    public CustomerOrderRequest sampleVarianceTotalMinor(){
        return sampleVarianceTotalMinorAs(prefix("sampleVarianceOf",CustomerOrder.TOTAL_MINOR_PROPERTY));
    }

    public CustomerOrderRequest sampleVarianceTotalMinorAs(String retName){
        super.sampleVariance(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
        return this;
    }
    public CustomerOrderRequest samplePopulationVarianceTotalMinor(){
        return samplePopulationVarianceTotalMinorAs(prefix("samplePopulationVarianceOf",CustomerOrder.TOTAL_MINOR_PROPERTY));
    }

    public CustomerOrderRequest samplePopulationVarianceTotalMinorAs(String retName){
        super.samplePopulationVariance(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
        return this;
    }
    public CustomerOrderRequest<T> groupByCommercePlatformWithDetails(){
       return groupByCommercePlatformWithDetails(Q.commercePlatforms().unlimited());
    }

    public CustomerOrderRequest<T> groupByCommercePlatformWithDetails(CommercePlatformRequest subRequest){
       aggregate(CustomerOrder.COMMERCE_PLATFORM_PROPERTY, subRequest);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderStatusWithDetails(){
       return groupByOrderStatusWithDetails(Q.orderStatuses().unlimited());
    }

    public CustomerOrderRequest<T> groupByOrderStatusWithDetails(OrderStatusRequest subRequest){
       aggregate(CustomerOrder.ORDER_STATUS_PROPERTY, subRequest);
       return this;
    }









    public CustomerOrderRequest<T> groupByOrderItemsWithDetails(OrderItemRequest subRequest){
       aggregate(CustomerOrder.ORDER_ITEM_LIST_PROPERTY, subRequest);
       return this;
    }

    public CustomerOrderRequest<T> groupById(){
       groupBy(CustomerOrder.ID_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByIdAs(String retName){
       groupBy(retName, CustomerOrder.ID_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByIdWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.ID_PROPERTY, function);
       return this;
    }
    public CustomerOrderRequest<T> groupByCommercePlatformWith(CommercePlatformRequest subRequest){
       groupBy(CustomerOrder.COMMERCE_PLATFORM_PROPERTY, subRequest);
       return this;
    }
    public CustomerOrderRequest<T> groupByCommercePlatform(){
       groupBy(CustomerOrder.COMMERCE_PLATFORM_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByCommercePlatformAs(String retName){
       groupBy(retName, CustomerOrder.COMMERCE_PLATFORM_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByCommercePlatformWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.COMMERCE_PLATFORM_PROPERTY, function);
       return this;
    }
    public CustomerOrderRequest<T> groupByOrderStatusWith(OrderStatusRequest subRequest){
       groupBy(CustomerOrder.ORDER_STATUS_PROPERTY, subRequest);
       return this;
    }
    public CustomerOrderRequest<T> groupByOrderStatus(){
       groupBy(CustomerOrder.ORDER_STATUS_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderStatusAs(String retName){
       groupBy(retName, CustomerOrder.ORDER_STATUS_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderStatusWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.ORDER_STATUS_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderNumber(){
       groupBy(CustomerOrder.ORDER_NUMBER_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderNumberAs(String retName){
       groupBy(retName, CustomerOrder.ORDER_NUMBER_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderNumberWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.ORDER_NUMBER_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> groupByBuyerReference(){
       groupBy(CustomerOrder.BUYER_REFERENCE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByBuyerReferenceAs(String retName){
       groupBy(retName, CustomerOrder.BUYER_REFERENCE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByBuyerReferenceWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.BUYER_REFERENCE_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> groupByCurrencyCode(){
       groupBy(CustomerOrder.CURRENCY_CODE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByCurrencyCodeAs(String retName){
       groupBy(retName, CustomerOrder.CURRENCY_CODE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByCurrencyCodeWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.CURRENCY_CODE_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> groupByTotalMinor(){
       groupBy(CustomerOrder.TOTAL_MINOR_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByTotalMinorAs(String retName){
       groupBy(retName, CustomerOrder.TOTAL_MINOR_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByTotalMinorWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.TOTAL_MINOR_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderNote(){
       groupBy(CustomerOrder.ORDER_NOTE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderNoteAs(String retName){
       groupBy(retName, CustomerOrder.ORDER_NOTE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByOrderNoteWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.ORDER_NOTE_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> groupByCreateTime(){
       groupBy(CustomerOrder.CREATE_TIME_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByCreateTimeAs(String retName){
       groupBy(retName, CustomerOrder.CREATE_TIME_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByCreateTimeWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.CREATE_TIME_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> groupByUpdateTime(){
       groupBy(CustomerOrder.UPDATE_TIME_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByUpdateTimeAs(String retName){
       groupBy(retName, CustomerOrder.UPDATE_TIME_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByUpdateTimeWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.UPDATE_TIME_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> groupByVersion(){
       groupBy(CustomerOrder.VERSION_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByVersionAs(String retName){
       groupBy(retName, CustomerOrder.VERSION_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> groupByVersionWithFunction(String retName, AggrFunction function){
       groupBy(retName, CustomerOrder.VERSION_PROPERTY, function);
       return this;
    }

    public CustomerOrderRequest<T> withOrderStatusIsDraft(){
       filterByOrderStatus(com.example.orderworkflowservice.Constants.ORDER_STATUS_DRAFT);
       return this;
    }


    public CustomerOrderRequest<T> withOrderStatusIsConfirmed(){
       filterByOrderStatus(com.example.orderworkflowservice.Constants.ORDER_STATUS_CONFIRMED);
       return this;
    }


    public CustomerOrderRequest<T> withOrderStatusIsCancelled(){
       filterByOrderStatus(com.example.orderworkflowservice.Constants.ORDER_STATUS_CANCELLED);
       return this;
    }




    public CustomerOrderRequest<T> orderByIdAscending(){
       addOrderByAscending(CustomerOrder.ID_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByIdDescending(){
       addOrderByDescending(CustomerOrder.ID_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByCommercePlatformAscending(){
       addOrderByAscending(CustomerOrder.COMMERCE_PLATFORM_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByCommercePlatformDescending(){
       addOrderByDescending(CustomerOrder.COMMERCE_PLATFORM_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByOrderStatusAscending(){
       addOrderByAscending(CustomerOrder.ORDER_STATUS_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByOrderStatusDescending(){
       addOrderByDescending(CustomerOrder.ORDER_STATUS_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByOrderNumberAscending(){
       addOrderByAscending(CustomerOrder.ORDER_NUMBER_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByOrderNumberDescending(){
       addOrderByDescending(CustomerOrder.ORDER_NUMBER_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> orderByOrderNumberAscendingUsingGBK(){
       addOrderByAscendingUsingGBK(CustomerOrder.ORDER_NUMBER_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByOrderNumberDescendingUsingGBK(){
       addOrderByDescendingUsingGBK(CustomerOrder.ORDER_NUMBER_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> orderByBuyerReferenceAscending(){
       addOrderByAscending(CustomerOrder.BUYER_REFERENCE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByBuyerReferenceDescending(){
       addOrderByDescending(CustomerOrder.BUYER_REFERENCE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> orderByBuyerReferenceAscendingUsingGBK(){
       addOrderByAscendingUsingGBK(CustomerOrder.BUYER_REFERENCE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByBuyerReferenceDescendingUsingGBK(){
       addOrderByDescendingUsingGBK(CustomerOrder.BUYER_REFERENCE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> orderByCurrencyCodeAscending(){
       addOrderByAscending(CustomerOrder.CURRENCY_CODE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByCurrencyCodeDescending(){
       addOrderByDescending(CustomerOrder.CURRENCY_CODE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> orderByCurrencyCodeAscendingUsingGBK(){
       addOrderByAscendingUsingGBK(CustomerOrder.CURRENCY_CODE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByCurrencyCodeDescendingUsingGBK(){
       addOrderByDescendingUsingGBK(CustomerOrder.CURRENCY_CODE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> orderByTotalMinorAscending(){
       addOrderByAscending(CustomerOrder.TOTAL_MINOR_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByTotalMinorDescending(){
       addOrderByDescending(CustomerOrder.TOTAL_MINOR_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByOrderNoteAscending(){
       addOrderByAscending(CustomerOrder.ORDER_NOTE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByOrderNoteDescending(){
       addOrderByDescending(CustomerOrder.ORDER_NOTE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> orderByOrderNoteAscendingUsingGBK(){
       addOrderByAscendingUsingGBK(CustomerOrder.ORDER_NOTE_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByOrderNoteDescendingUsingGBK(){
       addOrderByDescendingUsingGBK(CustomerOrder.ORDER_NOTE_PROPERTY);
       return this;
    }
    public CustomerOrderRequest<T> orderByCreateTimeAscending(){
       addOrderByAscending(CustomerOrder.CREATE_TIME_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByCreateTimeDescending(){
       addOrderByDescending(CustomerOrder.CREATE_TIME_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByUpdateTimeAscending(){
       addOrderByAscending(CustomerOrder.UPDATE_TIME_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByUpdateTimeDescending(){
       addOrderByDescending(CustomerOrder.UPDATE_TIME_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByVersionAscending(){
       addOrderByAscending(CustomerOrder.VERSION_PROPERTY);
       return this;
    }

    public CustomerOrderRequest<T> orderByVersionDescending(){
       addOrderByDescending(CustomerOrder.VERSION_PROPERTY);
       return this;
    }


    public CustomerOrderRequest<T> statsFromOrderItemsAs(String name, OrderItemRequest subRequest){
       return statsFromOrderItemsAs(name, subRequest, false);
    }

    public CustomerOrderRequest<T> statsFromOrderItemsAs(String name, OrderItemRequest subRequest, boolean singleResult){
       addRelationAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY, singleResult,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "statsFromOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
       return this;
    }

    public CustomerOrderRequest<T> statsFromOrderItems(OrderItemRequest subRequest){
       return statsFromOrderItemsAs(REFINEMENTS, subRequest);
    }
    public CommercePlatformRequest rollUpToCommercePlatform(){
       CommercePlatformRequest commercePlatform = Q.commercePlatforms().unlimited();
       this.withCommercePlatformMatching(commercePlatform)
           .groupByCommercePlatformWith(commercePlatform);
       return commercePlatform;
    }

    public OrderStatusRequest rollUpToOrderStatus(){
       OrderStatusRequest orderStatus = Q.orderStatuses().unlimited();
       this.withOrderStatusMatching(orderStatus)
           .groupByOrderStatusWith(orderStatus);
       return orderStatus;
    }









    public CustomerOrderRequest<T> countOrderItems(){
        addRelationCount("Count", Q.orderItems().unlimited(), OrderItem.CUSTOMER_ORDER_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> countOrderItemsAs(String name){
        addRelationCount(name, Q.orderItems().unlimited(), OrderItem.CUSTOMER_ORDER_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> countOrderItemsWith(String name, OrderItemRequest subRequest){
        addRelationCount(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countOrderItemsWith", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> minQuantityOfOrderItems(){
        addRelationScalarAggregate("minQuantityOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minQuantityOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> minQuantityOfOrderItemsAs(String name){
        return minQuantityOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> minQuantityOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minQuantityOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> maxQuantityOfOrderItems(){
        addRelationScalarAggregate("maxQuantityOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxQuantityOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> maxQuantityOfOrderItemsAs(String name){
        return maxQuantityOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> maxQuantityOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxQuantityOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> sumQuantityOfOrderItems(){
        addRelationScalarAggregate("sumQuantityOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumQuantityOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> sumQuantityOfOrderItemsAs(String name){
        return sumQuantityOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> sumQuantityOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumQuantityOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> avgQuantityOfOrderItems(){
        addRelationScalarAggregate("avgQuantityOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgQuantityOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> avgQuantityOfOrderItemsAs(String name){
        return avgQuantityOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> avgQuantityOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgQuantityOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> standardDeviationQuantityOfOrderItems(){
        addRelationScalarAggregate("stdDevQuantityOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationQuantityOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> standardDeviationQuantityOfOrderItemsAs(String name){
        return standardDeviationQuantityOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> standardDeviationQuantityOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationQuantityOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationQuantityOfOrderItems(){
        addRelationScalarAggregate("stdDevPopQuantityOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationQuantityOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationQuantityOfOrderItemsAs(String name){
        return squareRootOfPopulationStandardDeviationQuantityOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationQuantityOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationQuantityOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> sampleVarianceQuantityOfOrderItems(){
        addRelationScalarAggregate("varSampQuantityOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceQuantityOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> sampleVarianceQuantityOfOrderItemsAs(String name){
        return sampleVarianceQuantityOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> sampleVarianceQuantityOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceQuantityOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> samplePopulationVarianceQuantityOfOrderItems(){
        addRelationScalarAggregate("varPopQuantityOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceQuantityOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> samplePopulationVarianceQuantityOfOrderItemsAs(String name){
        return samplePopulationVarianceQuantityOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> samplePopulationVarianceQuantityOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.QUANTITY_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceQuantityOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> minUnitPriceMinorOfOrderItems(){
        addRelationScalarAggregate("minUnitPriceMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minUnitPriceMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> minUnitPriceMinorOfOrderItemsAs(String name){
        return minUnitPriceMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> minUnitPriceMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minUnitPriceMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> maxUnitPriceMinorOfOrderItems(){
        addRelationScalarAggregate("maxUnitPriceMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxUnitPriceMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> maxUnitPriceMinorOfOrderItemsAs(String name){
        return maxUnitPriceMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> maxUnitPriceMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxUnitPriceMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> sumUnitPriceMinorOfOrderItems(){
        addRelationScalarAggregate("sumUnitPriceMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumUnitPriceMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> sumUnitPriceMinorOfOrderItemsAs(String name){
        return sumUnitPriceMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> sumUnitPriceMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumUnitPriceMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> avgUnitPriceMinorOfOrderItems(){
        addRelationScalarAggregate("avgUnitPriceMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgUnitPriceMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> avgUnitPriceMinorOfOrderItemsAs(String name){
        return avgUnitPriceMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> avgUnitPriceMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgUnitPriceMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> standardDeviationUnitPriceMinorOfOrderItems(){
        addRelationScalarAggregate("stdDevUnitPriceMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationUnitPriceMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> standardDeviationUnitPriceMinorOfOrderItemsAs(String name){
        return standardDeviationUnitPriceMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> standardDeviationUnitPriceMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationUnitPriceMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItems(){
        addRelationScalarAggregate("stdDevPopUnitPriceMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItemsAs(String name){
        return squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> sampleVarianceUnitPriceMinorOfOrderItems(){
        addRelationScalarAggregate("varSampUnitPriceMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceUnitPriceMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> sampleVarianceUnitPriceMinorOfOrderItemsAs(String name){
        return sampleVarianceUnitPriceMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> sampleVarianceUnitPriceMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceUnitPriceMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> samplePopulationVarianceUnitPriceMinorOfOrderItems(){
        addRelationScalarAggregate("varPopUnitPriceMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceUnitPriceMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> samplePopulationVarianceUnitPriceMinorOfOrderItemsAs(String name){
        return samplePopulationVarianceUnitPriceMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> samplePopulationVarianceUnitPriceMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.UNIT_PRICE_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceUnitPriceMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> minLineTotalMinorOfOrderItems(){
        addRelationScalarAggregate("minLineTotalMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minLineTotalMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> minLineTotalMinorOfOrderItemsAs(String name){
        return minLineTotalMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> minLineTotalMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minLineTotalMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> maxLineTotalMinorOfOrderItems(){
        addRelationScalarAggregate("maxLineTotalMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxLineTotalMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> maxLineTotalMinorOfOrderItemsAs(String name){
        return maxLineTotalMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> maxLineTotalMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxLineTotalMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> sumLineTotalMinorOfOrderItems(){
        addRelationScalarAggregate("sumLineTotalMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumLineTotalMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> sumLineTotalMinorOfOrderItemsAs(String name){
        return sumLineTotalMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> sumLineTotalMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumLineTotalMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> avgLineTotalMinorOfOrderItems(){
        addRelationScalarAggregate("avgLineTotalMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgLineTotalMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> avgLineTotalMinorOfOrderItemsAs(String name){
        return avgLineTotalMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> avgLineTotalMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgLineTotalMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> standardDeviationLineTotalMinorOfOrderItems(){
        addRelationScalarAggregate("stdDevLineTotalMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationLineTotalMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> standardDeviationLineTotalMinorOfOrderItemsAs(String name){
        return standardDeviationLineTotalMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> standardDeviationLineTotalMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationLineTotalMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItems(){
        addRelationScalarAggregate("stdDevPopLineTotalMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItemsAs(String name){
        return squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> sampleVarianceLineTotalMinorOfOrderItems(){
        addRelationScalarAggregate("varSampLineTotalMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceLineTotalMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> sampleVarianceLineTotalMinorOfOrderItemsAs(String name){
        return sampleVarianceLineTotalMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> sampleVarianceLineTotalMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceLineTotalMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }
    public CustomerOrderRequest<T> samplePopulationVarianceLineTotalMinorOfOrderItems(){
        addRelationScalarAggregate("varPopLineTotalMinorOfOrderItems", Q.orderItems().unlimited(),
            OrderItem.CUSTOMER_ORDER_PROPERTY, OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceLineTotalMinorOfOrderItems", null, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

    public CustomerOrderRequest<T> samplePopulationVarianceLineTotalMinorOfOrderItemsAs(String name){
        return samplePopulationVarianceLineTotalMinorOfOrderItemsAs(name, Q.orderItems().unlimited());
    }

    public CustomerOrderRequest<T> samplePopulationVarianceLineTotalMinorOfOrderItemsAs(String name, OrderItemRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderItem.CUSTOMER_ORDER_PROPERTY,
            OrderItem.LINE_TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceLineTotalMinorOfOrderItemsAs", name, CustomerOrder.ORDER_ITEM_LIST_PROPERTY));
        return this;
    }

   public CustomerOrderRequest<T> facetByCommercePlatformAs(String facetName, CommercePlatformRequest commercePlatform){
       return facetByCommercePlatformAs(facetName, commercePlatform, true);
   }

   public CustomerOrderRequest<T> facetByCommercePlatformAs(String facetName, CommercePlatformRequest commercePlatform, boolean includeAllFacets){
       addFacet(facetName, CustomerOrder.COMMERCE_PLATFORM_PROPERTY, commercePlatform, includeAllFacets,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.FACET, "facetByCommercePlatformAs", facetName, CustomerOrder.COMMERCE_PLATFORM_PROPERTY));
       return this;
   }
   public CustomerOrderRequest<T> facetByOrderStatusAs(String facetName, OrderStatusRequest orderStatus){
       return facetByOrderStatusAs(facetName, orderStatus, true);
   }

   public CustomerOrderRequest<T> facetByOrderStatusAs(String facetName, OrderStatusRequest orderStatus, boolean includeAllFacets){
       addFacet(facetName, CustomerOrder.ORDER_STATUS_PROPERTY, orderStatus, includeAllFacets,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.FACET, "facetByOrderStatusAs", facetName, CustomerOrder.ORDER_STATUS_PROPERTY));
       return this;
   }


    /**
     * get topN records
     * @param topN  records number
     */
    public CustomerOrderRequest<T> top(int topN) {
        super.top(topN);
        return this;
    }

    /** Cross-runtime bounded-query alias. */
    public CustomerOrderRequest<T> limit(int limit) {
        return top(limit);
    }

    /**
     * get records from offset(inclusive) to offset+size(exclusive)
     * @param offset record offset
     * @param size records number
     */
    public CustomerOrderRequest<T> offset(int offset, int size) {
        super.offset(offset, size);
        return this;
    }

    /**
     * retrieve all records
     */
    public CustomerOrderRequest<T> unlimited() {
        super.unlimited();
        return this;
    }

    /**
     * get records of one page
     * @param pageNumber page number(1-based)
     * @param pageSize page size
     */
    public CustomerOrderRequest<T> page(int pageNumber, int pageSize) {
        int offset = (pageNumber - 1) * pageSize;
        return offset(offset, pageSize);
   }

    /**
     * get records of one page, default page size is 10
     * @param pageNumber page number(1-based)
     */
    public CustomerOrderRequest<T> page(int pageNumber) {
        return page(pageNumber, 10);
   }
}