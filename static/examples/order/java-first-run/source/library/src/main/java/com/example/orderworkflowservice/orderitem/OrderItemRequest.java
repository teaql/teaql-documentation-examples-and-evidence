
package com.example.orderworkflowservice.orderitem;

import com.example.orderworkflowservice.Q;
import com.example.orderworkflowservice.customerorder.CustomerOrder;
import com.example.orderworkflowservice.customerorder.CustomerOrderRequest;
import io.teaql.core.AggrFunction;
import io.teaql.core.BaseRequest;
import io.teaql.core.PropertyReference;
import io.teaql.core.SearchCriteria;
import io.teaql.core.SubQuerySearchCriteria;
import io.teaql.core.criteria.Operator;
import io.teaql.core.criteria.TwoOperatorCriteria;
import java.time.LocalDateTime;
import java.util.Date;

public class OrderItemRequest<T extends OrderItem> extends BaseRequest<T> {

    /**
     * @deprecated AI agents and business code must use the generated Q facade
     *             instead of constructing request builders directly.
     */
    @Deprecated
    @SuppressWarnings("unchecked")
    public OrderItemRequest(Class<T> returnType){
        this(returnType, () -> (T) new OrderItem());
    }

    protected OrderItemRequest(Class<T> returnType, java.util.function.Supplier<? extends T> factory){
        super(returnType, factory);
        selectId();
        selectVersion();
    }

    public OrderItemRequest<T> comment(String comment){
         super.internalComment(comment);
         return this;
    }

    // purpose() 继承自 BaseRequest，返回 ExecutableRequest（终结方法）

    public OrderItemRequest<T> returnType(Class<? extends T> returnType){
        super.setReturnType(returnType);
        return this;
    }

    public OrderItemRequest<T> enableAggregationCache(long cacheExpiredMillis){
        super.enableAggregationCache();
        super.aggregateCacheTime(cacheExpiredMillis);
        return this;
    }

    public OrderItemRequest<T> enableAggregationCache(){
        return enableAggregationCache(0l);
    }


    public OrderItemRequest<T> propagateAggregationCache(long cacheExpiredMillis){
        super.propagateAggregationCache(cacheExpiredMillis);
        return this;
    }

    /**
     * Accept best-effort stateful seek optimization for browsing consecutive pages.
     * Do not use this for business processing that must visit every row exactly once.
     */
    public OrderItemRequest<T> optimizeForContinuousPageFetch(){
        super.optimizeForContinuousPageFetch();
        return this;
    }

    public OrderItemRequest<T> optimizeForContinuousPageFetch(String namespace, int ttlSeconds){
        super.optimizeForContinuousPageFetch(namespace, ttlSeconds);
        return this;
    }

    public OrderItemRequest<T> optimizePaginationWithIdSet(){
        super.optimizePaginationWithIdSet();
        return this;
    }

    public OrderItemRequest<T> optimizePaginationWithIdSet(
            String namespace, int ttlSeconds, int maxIds){
        super.optimizePaginationWithIdSet(namespace, ttlSeconds, maxIds);
        return this;
    }

    public OrderItemRequest<T> topNProbeParentThreshold(int threshold){
        super.topNProbeParentThreshold(threshold);
        return this;
    }

    public OrderItemRequest<T> appendSearchCriteria(SearchCriteria searchCriteria){
        return (OrderItemRequest<T>)super.appendSearchCriteria(searchCriteria);
    }

    public OrderItemRequest<T> filter(String property1, Operator operator, String property2){
        return appendSearchCriteria(new TwoOperatorCriteria(operator, new PropertyReference(property1), new PropertyReference(property2)));
    }


    public OrderItemRequest<T> matchingAnyOf(OrderItemRequest orderItem){
        super.internalMatchAny(orderItem);
        return this;
    }

    public OrderItemRequest<T> enhanceChildrenIfNeeded(){
        return this;
    }

    public OrderItemRequest<T> withDeletedRows(){
        super.withDeletedRows();
        return this;
    }

    public OrderItemRequest<T> deletedRowsOnly(){
        super.deletedRowsOnly();
        return this;
    }

    public OrderItemRequest<T> selectSelf(){
        super.selectSelf();
        return selectId().selectCustomerOrderIdOnly().selectSkuCode().selectProductName().selectQuantity().selectUnitPriceMinor().selectLineTotalMinor().selectCreateTime().selectUpdateTime().selectVersion();
    }

    public OrderItemRequest<T> selectSelfFields(){
        return selectSelf();
    }

    public OrderItemRequest<T> selectSelfWithoutParent(){
        selectId();
        selectVersion();
        selectProperty(OrderItem.ID_PROPERTY);
        selectProperty(OrderItem.CUSTOMER_ORDER_PROPERTY);
        selectProperty(OrderItem.SKU_CODE_PROPERTY);
        selectProperty(OrderItem.PRODUCT_NAME_PROPERTY);
        selectProperty(OrderItem.QUANTITY_PROPERTY);
        selectProperty(OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        selectProperty(OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        selectProperty(OrderItem.CREATE_TIME_PROPERTY);
        selectProperty(OrderItem.UPDATE_TIME_PROPERTY);
        selectProperty(OrderItem.VERSION_PROPERTY);
        return this;
    }

    public OrderItemRequest<T> selectAll(){
        super.selectAll();
        return selectId().selectCustomerOrder().selectSkuCode().selectProductName().selectQuantity().selectUnitPriceMinor().selectLineTotalMinor().selectCreateTime().selectUpdateTime().selectVersion();
    }

    public OrderItemRequest<T> selectChildren(){
        super.selectAny();
        return selectId().selectCustomerOrder().selectSkuCode().selectProductName().selectQuantity().selectUnitPriceMinor().selectLineTotalMinor().selectCreateTime().selectUpdateTime().selectVersion();
    }


    public OrderItemRequest<T> selectId(){
       selectProperty(OrderItem.ID_PROPERTY);
       return this;
    }

    /**
     * fill the id with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  id) to fetch id property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public OrderItemRequest<T> unselectId(){
       unselectProperty(OrderItem.ID_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectCustomerOrderIdOnly(){
       selectProperty(OrderItem.CUSTOMER_ORDER_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> selectCustomerOrder(){
        return selectCustomerOrderWith(Q.customerOrders().unlimited().selectSelf());
    }

    public OrderItemRequest<T> selectCustomerOrderWith(CustomerOrderRequest customerOrder){
       selectProperty(OrderItem.CUSTOMER_ORDER_PROPERTY);
       enhanceRelation(OrderItem.CUSTOMER_ORDER_PROPERTY, customerOrder,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_SELECT, "selectCustomerOrderWith", null, OrderItem.CUSTOMER_ORDER_PROPERTY));
       return this;
    }

    public OrderItemRequest<T> unselectCustomerOrder(){
       unselectProperty(OrderItem.CUSTOMER_ORDER_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectSkuCode(){
       selectProperty(OrderItem.SKU_CODE_PROPERTY);
       return this;
    }

    /**
     * fill the skuCode with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  skuCode) to fetch skuCode property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public OrderItemRequest<T> unselectSkuCode(){
       unselectProperty(OrderItem.SKU_CODE_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectProductName(){
       selectProperty(OrderItem.PRODUCT_NAME_PROPERTY);
       return this;
    }

    /**
     * fill the productName with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  productName) to fetch productName property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public OrderItemRequest<T> unselectProductName(){
       unselectProperty(OrderItem.PRODUCT_NAME_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectQuantity(){
       selectProperty(OrderItem.QUANTITY_PROPERTY);
       return this;
    }

    /**
     * fill the quantity with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  quantity) to fetch quantity property.
     * @param rawSqlSegment  customized rawSqlSegment
     */


    /**
     * fill the quantity with customized aggrFunction, TEAQL uses ({aggrFunction}(quantity) AS quantity to fetch quantity property.
     * @param aggrFunction  aggrFunction
     */
    public OrderItemRequest<T> selectQuantity(AggrFunction aggrFunction){
       selectProperty(OrderItem.QUANTITY_PROPERTY, aggrFunction);
       return this;
    }


    public OrderItemRequest<T> unselectQuantity(){
       unselectProperty(OrderItem.QUANTITY_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectUnitPriceMinor(){
       selectProperty(OrderItem.UNIT_PRICE_MINOR_PROPERTY);
       return this;
    }

    /**
     * fill the unitPriceMinor with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  unitPriceMinor) to fetch unitPriceMinor property.
     * @param rawSqlSegment  customized rawSqlSegment
     */


    /**
     * fill the unitPriceMinor with customized aggrFunction, TEAQL uses ({aggrFunction}(unitPriceMinor) AS unitPriceMinor to fetch unitPriceMinor property.
     * @param aggrFunction  aggrFunction
     */
    public OrderItemRequest<T> selectUnitPriceMinor(AggrFunction aggrFunction){
       selectProperty(OrderItem.UNIT_PRICE_MINOR_PROPERTY, aggrFunction);
       return this;
    }


    public OrderItemRequest<T> unselectUnitPriceMinor(){
       unselectProperty(OrderItem.UNIT_PRICE_MINOR_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectLineTotalMinor(){
       selectProperty(OrderItem.LINE_TOTAL_MINOR_PROPERTY);
       return this;
    }

    /**
     * fill the lineTotalMinor with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  lineTotalMinor) to fetch lineTotalMinor property.
     * @param rawSqlSegment  customized rawSqlSegment
     */


    /**
     * fill the lineTotalMinor with customized aggrFunction, TEAQL uses ({aggrFunction}(lineTotalMinor) AS lineTotalMinor to fetch lineTotalMinor property.
     * @param aggrFunction  aggrFunction
     */
    public OrderItemRequest<T> selectLineTotalMinor(AggrFunction aggrFunction){
       selectProperty(OrderItem.LINE_TOTAL_MINOR_PROPERTY, aggrFunction);
       return this;
    }


    public OrderItemRequest<T> unselectLineTotalMinor(){
       unselectProperty(OrderItem.LINE_TOTAL_MINOR_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectCreateTime(){
       selectProperty(OrderItem.CREATE_TIME_PROPERTY);
       return this;
    }

    /**
     * fill the createTime with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  createTime) to fetch createTime property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public OrderItemRequest<T> unselectCreateTime(){
       unselectProperty(OrderItem.CREATE_TIME_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectUpdateTime(){
       selectProperty(OrderItem.UPDATE_TIME_PROPERTY);
       return this;
    }

    /**
     * fill the updateTime with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  updateTime) to fetch updateTime property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public OrderItemRequest<T> unselectUpdateTime(){
       unselectProperty(OrderItem.UPDATE_TIME_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> selectVersion(){
       selectProperty(OrderItem.VERSION_PROPERTY);
       return this;
    }

    /**
     * fill the version with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  version) to fetch version property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public OrderItemRequest<T> unselectVersion(){
       unselectProperty(OrderItem.VERSION_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> withId(Operator operator, Object... values){
       return appendSearchCriteria(createIdCriteria(operator, values));
    }

    public SearchCriteria createIdCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.ID_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withIdIsNot(Long id){
       return withId(Operator.NOT_EQUAL, id);
    }

    public OrderItemRequest<T> withIdIn(Long... id){
       return withId(Operator.IN, (Object[])id);
    }

    public OrderItemRequest<T> withIdNotIn(Long... id){
       return withId(Operator.NOT_IN, (Object[])id);
    }
    public OrderItemRequest<T> withIdIs(Long id){
       return withId(Operator.EQUAL, id);
    }



    public OrderItemRequest<T> filterByCustomerOrder(CustomerOrder... customerOrder){
      if (customerOrder == null || customerOrder.length == 0) {
        throw new IllegalArgumentException("filterByCustomerOrder parameter customerOrder cannot be empty");
      }
      return appendSearchCriteria(createCustomerOrderCriteria(Operator.EQUAL, (Object[])customerOrder));
    }

    public OrderItemRequest<T> withCustomerOrder(Operator operator, Object... values){
       return appendSearchCriteria(createCustomerOrderCriteria(operator, values));
    }

    public OrderItemRequest<T> withCustomerOrderIsUnknown(){
       return withCustomerOrder(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withCustomerOrderIsKnown(){
       return withCustomerOrder(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createCustomerOrderCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.CUSTOMER_ORDER_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> filterByCustomerOrder(Long customerOrder){
      if(customerOrder == null){
         return this;
      }
      return withCustomerOrder(Operator.EQUAL, customerOrder);
    }
    public OrderItemRequest<T> withCustomerOrderMatching(CustomerOrderRequest customerOrder){
       return appendSearchCriteria(new SubQuerySearchCriteria(OrderItem.CUSTOMER_ORDER_PROPERTY, customerOrder, CustomerOrder.ID_PROPERTY));
    }

    public OrderItemRequest<T> withoutCustomerOrderMatching(CustomerOrderRequest customerOrder){
       return appendSearchCriteria(SearchCriteria.not(
           new SubQuerySearchCriteria(OrderItem.CUSTOMER_ORDER_PROPERTY, customerOrder, CustomerOrder.ID_PROPERTY)));
    }

    public OrderItemRequest<T> filterBySkuCode(String... skuCode){
      if (skuCode == null || skuCode.length == 0) {
        throw new IllegalArgumentException("filterBySkuCode parameter skuCode cannot be empty");
      }
      return appendSearchCriteria(createSkuCodeCriteria(Operator.EQUAL, (Object[])skuCode));
    }

    public OrderItemRequest<T> withSkuCode(Operator operator, Object... values){
       return appendSearchCriteria(createSkuCodeCriteria(operator, values));
    }

    public OrderItemRequest<T> withSkuCodeIsUnknown(){
       return withSkuCode(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withSkuCodeIsKnown(){
       return withSkuCode(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createSkuCodeCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.SKU_CODE_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withSkuCodeIsNot(String skuCode){
       return withSkuCode(Operator.NOT_EQUAL, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeIn(String... skuCode){
       return withSkuCode(Operator.IN, (Object[])skuCode);
    }

    public OrderItemRequest<T> withSkuCodeNotIn(String... skuCode){
       return withSkuCode(Operator.NOT_IN, (Object[])skuCode);
    }
    public OrderItemRequest<T> withSkuCodeGreaterThan(String skuCode){
       return withSkuCode(Operator.GREATER_THAN, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeGreaterThanOrEqualTo(String skuCode){
       return withSkuCode(Operator.GREATER_THAN_OR_EQUAL, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeLessThan(String skuCode){
       return withSkuCode(Operator.LESS_THAN, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeLessThanOrEqualTo(String skuCode){
       return withSkuCode(Operator.LESS_THAN_OR_EQUAL, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeBetween(String startOfSkuCode, String endOfSkuCode){
       return withSkuCode(Operator.BETWEEN, startOfSkuCode, endOfSkuCode);
    }
    public OrderItemRequest<T> withSkuCodeStartingWith(String skuCode){
       return withSkuCode(Operator.BEGIN_WITH, skuCode);
    }
    public OrderItemRequest<T> withSkuCodeContaining(String skuCode){
       return withSkuCode(Operator.CONTAIN, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeNotContaining(String skuCode){
       return withSkuCode(Operator.NOT_CONTAIN, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeNotStartingWith(String skuCode){
       return withSkuCode(Operator.NOT_BEGIN_WITH, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeEndingWith(String skuCode){
       return withSkuCode(Operator.END_WITH, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeNotEndingWith(String skuCode){
       return withSkuCode(Operator.NOT_END_WITH, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeIs(String skuCode){
       return withSkuCode(Operator.EQUAL, skuCode);
    }

    public OrderItemRequest<T> withSkuCodeSoundingLike(String skuCode){
       return withSkuCode(Operator.SOUNDS_LIKE, skuCode);
    }



    public OrderItemRequest<T> filterByProductName(String... productName){
      if (productName == null || productName.length == 0) {
        throw new IllegalArgumentException("filterByProductName parameter productName cannot be empty");
      }
      return appendSearchCriteria(createProductNameCriteria(Operator.EQUAL, (Object[])productName));
    }

    public OrderItemRequest<T> withProductName(Operator operator, Object... values){
       return appendSearchCriteria(createProductNameCriteria(operator, values));
    }

    public OrderItemRequest<T> withProductNameIsUnknown(){
       return withProductName(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withProductNameIsKnown(){
       return withProductName(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createProductNameCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.PRODUCT_NAME_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withProductNameIsNot(String productName){
       return withProductName(Operator.NOT_EQUAL, productName);
    }

    public OrderItemRequest<T> withProductNameIn(String... productName){
       return withProductName(Operator.IN, (Object[])productName);
    }

    public OrderItemRequest<T> withProductNameNotIn(String... productName){
       return withProductName(Operator.NOT_IN, (Object[])productName);
    }
    public OrderItemRequest<T> withProductNameGreaterThan(String productName){
       return withProductName(Operator.GREATER_THAN, productName);
    }

    public OrderItemRequest<T> withProductNameGreaterThanOrEqualTo(String productName){
       return withProductName(Operator.GREATER_THAN_OR_EQUAL, productName);
    }

    public OrderItemRequest<T> withProductNameLessThan(String productName){
       return withProductName(Operator.LESS_THAN, productName);
    }

    public OrderItemRequest<T> withProductNameLessThanOrEqualTo(String productName){
       return withProductName(Operator.LESS_THAN_OR_EQUAL, productName);
    }

    public OrderItemRequest<T> withProductNameBetween(String startOfProductName, String endOfProductName){
       return withProductName(Operator.BETWEEN, startOfProductName, endOfProductName);
    }
    public OrderItemRequest<T> withProductNameStartingWith(String productName){
       return withProductName(Operator.BEGIN_WITH, productName);
    }
    public OrderItemRequest<T> withProductNameContaining(String productName){
       return withProductName(Operator.CONTAIN, productName);
    }

    public OrderItemRequest<T> withProductNameNotContaining(String productName){
       return withProductName(Operator.NOT_CONTAIN, productName);
    }

    public OrderItemRequest<T> withProductNameNotStartingWith(String productName){
       return withProductName(Operator.NOT_BEGIN_WITH, productName);
    }

    public OrderItemRequest<T> withProductNameEndingWith(String productName){
       return withProductName(Operator.END_WITH, productName);
    }

    public OrderItemRequest<T> withProductNameNotEndingWith(String productName){
       return withProductName(Operator.NOT_END_WITH, productName);
    }

    public OrderItemRequest<T> withProductNameIs(String productName){
       return withProductName(Operator.EQUAL, productName);
    }

    public OrderItemRequest<T> withProductNameSoundingLike(String productName){
       return withProductName(Operator.SOUNDS_LIKE, productName);
    }



    public OrderItemRequest<T> filterByQuantity(Integer... quantity){
      if (quantity == null || quantity.length == 0) {
        throw new IllegalArgumentException("filterByQuantity parameter quantity cannot be empty");
      }
      return appendSearchCriteria(createQuantityCriteria(Operator.EQUAL, (Object[])quantity));
    }

    public OrderItemRequest<T> withQuantity(Operator operator, Object... values){
       return appendSearchCriteria(createQuantityCriteria(operator, values));
    }

    public OrderItemRequest<T> withQuantityIsUnknown(){
       return withQuantity(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withQuantityIsKnown(){
       return withQuantity(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createQuantityCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.QUANTITY_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withQuantityIs(Integer quantity){
       return withQuantity(Operator.EQUAL, quantity);
    }

    public OrderItemRequest<T> withQuantityIsNot(Integer quantity){
       return withQuantity(Operator.NOT_EQUAL, quantity);
    }

    public OrderItemRequest<T> withQuantityIn(Integer... quantity){
       return withQuantity(Operator.IN, (Object[])quantity);
    }

    public OrderItemRequest<T> withQuantityNotIn(Integer... quantity){
       return withQuantity(Operator.NOT_IN, (Object[])quantity);
    }
    public OrderItemRequest<T> withQuantityGreaterThan(Integer quantity){
       return withQuantity(Operator.GREATER_THAN, quantity);
    }

    public OrderItemRequest<T> withQuantityGreaterThanOrEqualTo(Integer quantity){
       return withQuantity(Operator.GREATER_THAN_OR_EQUAL, quantity);
    }

    public OrderItemRequest<T> withQuantityLessThan(Integer quantity){
       return withQuantity(Operator.LESS_THAN, quantity);
    }

    public OrderItemRequest<T> withQuantityLessThanOrEqualTo(Integer quantity){
       return withQuantity(Operator.LESS_THAN_OR_EQUAL, quantity);
    }

    public OrderItemRequest<T> withQuantityBetween(Integer startOfQuantity, Integer endOfQuantity){
       return withQuantity(Operator.BETWEEN, startOfQuantity, endOfQuantity);
    }



    public OrderItemRequest<T> filterByUnitPriceMinor(Integer... unitPriceMinor){
      if (unitPriceMinor == null || unitPriceMinor.length == 0) {
        throw new IllegalArgumentException("filterByUnitPriceMinor parameter unitPriceMinor cannot be empty");
      }
      return appendSearchCriteria(createUnitPriceMinorCriteria(Operator.EQUAL, (Object[])unitPriceMinor));
    }

    public OrderItemRequest<T> withUnitPriceMinor(Operator operator, Object... values){
       return appendSearchCriteria(createUnitPriceMinorCriteria(operator, values));
    }

    public OrderItemRequest<T> withUnitPriceMinorIsUnknown(){
       return withUnitPriceMinor(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withUnitPriceMinorIsKnown(){
       return withUnitPriceMinor(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createUnitPriceMinorCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.UNIT_PRICE_MINOR_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withUnitPriceMinorIs(Integer unitPriceMinor){
       return withUnitPriceMinor(Operator.EQUAL, unitPriceMinor);
    }

    public OrderItemRequest<T> withUnitPriceMinorIsNot(Integer unitPriceMinor){
       return withUnitPriceMinor(Operator.NOT_EQUAL, unitPriceMinor);
    }

    public OrderItemRequest<T> withUnitPriceMinorIn(Integer... unitPriceMinor){
       return withUnitPriceMinor(Operator.IN, (Object[])unitPriceMinor);
    }

    public OrderItemRequest<T> withUnitPriceMinorNotIn(Integer... unitPriceMinor){
       return withUnitPriceMinor(Operator.NOT_IN, (Object[])unitPriceMinor);
    }
    public OrderItemRequest<T> withUnitPriceMinorGreaterThan(Integer unitPriceMinor){
       return withUnitPriceMinor(Operator.GREATER_THAN, unitPriceMinor);
    }

    public OrderItemRequest<T> withUnitPriceMinorGreaterThanOrEqualTo(Integer unitPriceMinor){
       return withUnitPriceMinor(Operator.GREATER_THAN_OR_EQUAL, unitPriceMinor);
    }

    public OrderItemRequest<T> withUnitPriceMinorLessThan(Integer unitPriceMinor){
       return withUnitPriceMinor(Operator.LESS_THAN, unitPriceMinor);
    }

    public OrderItemRequest<T> withUnitPriceMinorLessThanOrEqualTo(Integer unitPriceMinor){
       return withUnitPriceMinor(Operator.LESS_THAN_OR_EQUAL, unitPriceMinor);
    }

    public OrderItemRequest<T> withUnitPriceMinorBetween(Integer startOfUnitPriceMinor, Integer endOfUnitPriceMinor){
       return withUnitPriceMinor(Operator.BETWEEN, startOfUnitPriceMinor, endOfUnitPriceMinor);
    }



    public OrderItemRequest<T> filterByLineTotalMinor(Integer... lineTotalMinor){
      if (lineTotalMinor == null || lineTotalMinor.length == 0) {
        throw new IllegalArgumentException("filterByLineTotalMinor parameter lineTotalMinor cannot be empty");
      }
      return appendSearchCriteria(createLineTotalMinorCriteria(Operator.EQUAL, (Object[])lineTotalMinor));
    }

    public OrderItemRequest<T> withLineTotalMinor(Operator operator, Object... values){
       return appendSearchCriteria(createLineTotalMinorCriteria(operator, values));
    }

    public OrderItemRequest<T> withLineTotalMinorIsUnknown(){
       return withLineTotalMinor(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withLineTotalMinorIsKnown(){
       return withLineTotalMinor(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createLineTotalMinorCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.LINE_TOTAL_MINOR_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withLineTotalMinorIs(Integer lineTotalMinor){
       return withLineTotalMinor(Operator.EQUAL, lineTotalMinor);
    }

    public OrderItemRequest<T> withLineTotalMinorIsNot(Integer lineTotalMinor){
       return withLineTotalMinor(Operator.NOT_EQUAL, lineTotalMinor);
    }

    public OrderItemRequest<T> withLineTotalMinorIn(Integer... lineTotalMinor){
       return withLineTotalMinor(Operator.IN, (Object[])lineTotalMinor);
    }

    public OrderItemRequest<T> withLineTotalMinorNotIn(Integer... lineTotalMinor){
       return withLineTotalMinor(Operator.NOT_IN, (Object[])lineTotalMinor);
    }
    public OrderItemRequest<T> withLineTotalMinorGreaterThan(Integer lineTotalMinor){
       return withLineTotalMinor(Operator.GREATER_THAN, lineTotalMinor);
    }

    public OrderItemRequest<T> withLineTotalMinorGreaterThanOrEqualTo(Integer lineTotalMinor){
       return withLineTotalMinor(Operator.GREATER_THAN_OR_EQUAL, lineTotalMinor);
    }

    public OrderItemRequest<T> withLineTotalMinorLessThan(Integer lineTotalMinor){
       return withLineTotalMinor(Operator.LESS_THAN, lineTotalMinor);
    }

    public OrderItemRequest<T> withLineTotalMinorLessThanOrEqualTo(Integer lineTotalMinor){
       return withLineTotalMinor(Operator.LESS_THAN_OR_EQUAL, lineTotalMinor);
    }

    public OrderItemRequest<T> withLineTotalMinorBetween(Integer startOfLineTotalMinor, Integer endOfLineTotalMinor){
       return withLineTotalMinor(Operator.BETWEEN, startOfLineTotalMinor, endOfLineTotalMinor);
    }



    public OrderItemRequest<T> filterByCreateTime(LocalDateTime... createTime){
      if (createTime == null || createTime.length == 0) {
        throw new IllegalArgumentException("filterByCreateTime parameter createTime cannot be empty");
      }
      return appendSearchCriteria(createCreateTimeCriteria(Operator.EQUAL, (Object[])createTime));
    }

    public OrderItemRequest<T> withCreateTime(Operator operator, Object... values){
       return appendSearchCriteria(createCreateTimeCriteria(operator, values));
    }

    public OrderItemRequest<T> withCreateTimeIsUnknown(){
       return withCreateTime(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withCreateTimeIsKnown(){
       return withCreateTime(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createCreateTimeCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.CREATE_TIME_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withCreateTimeIs(LocalDateTime createTime){
       return withCreateTime(Operator.EQUAL, createTime);
    }

    public OrderItemRequest<T> withCreateTimeIsNot(LocalDateTime createTime){
       return withCreateTime(Operator.NOT_EQUAL, createTime);
    }

    public OrderItemRequest<T> withCreateTimeIn(LocalDateTime... createTime){
       return withCreateTime(Operator.IN, (Object[])createTime);
    }

    public OrderItemRequest<T> withCreateTimeNotIn(LocalDateTime... createTime){
       return withCreateTime(Operator.NOT_IN, (Object[])createTime);
    }
    public OrderItemRequest<T> withCreateTimeGreaterThan(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public OrderItemRequest<T> withCreateTimeGreaterThanOrEqualTo(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN_OR_EQUAL, createTime);
    }

    public OrderItemRequest<T> withCreateTimeLessThan(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public OrderItemRequest<T> withCreateTimeLessThanOrEqualTo(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN_OR_EQUAL, createTime);
    }

    public OrderItemRequest<T> withCreateTimeBetween(LocalDateTime startOfCreateTime, LocalDateTime endOfCreateTime){
       return withCreateTime(Operator.BETWEEN, startOfCreateTime, endOfCreateTime);
    }
    public OrderItemRequest<T> withCreateTimeBefore(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public OrderItemRequest<T> withCreateTimeBefore(Date createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public OrderItemRequest<T> withCreateTimeAfter(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public OrderItemRequest<T> withCreateTimeAfter(Date createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public OrderItemRequest<T> withCreateTimeBetween(Date startOfCreateTime, Date endOfCreateTime){
       return withCreateTime(Operator.BETWEEN, startOfCreateTime, endOfCreateTime);
    }




    public OrderItemRequest<T> filterByUpdateTime(LocalDateTime... updateTime){
      if (updateTime == null || updateTime.length == 0) {
        throw new IllegalArgumentException("filterByUpdateTime parameter updateTime cannot be empty");
      }
      return appendSearchCriteria(createUpdateTimeCriteria(Operator.EQUAL, (Object[])updateTime));
    }

    public OrderItemRequest<T> withUpdateTime(Operator operator, Object... values){
       return appendSearchCriteria(createUpdateTimeCriteria(operator, values));
    }

    public OrderItemRequest<T> withUpdateTimeIsUnknown(){
       return withUpdateTime(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withUpdateTimeIsKnown(){
       return withUpdateTime(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createUpdateTimeCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.UPDATE_TIME_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withUpdateTimeIs(LocalDateTime updateTime){
       return withUpdateTime(Operator.EQUAL, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeIsNot(LocalDateTime updateTime){
       return withUpdateTime(Operator.NOT_EQUAL, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeIn(LocalDateTime... updateTime){
       return withUpdateTime(Operator.IN, (Object[])updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeNotIn(LocalDateTime... updateTime){
       return withUpdateTime(Operator.NOT_IN, (Object[])updateTime);
    }
    public OrderItemRequest<T> withUpdateTimeGreaterThan(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeGreaterThanOrEqualTo(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN_OR_EQUAL, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeLessThan(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeLessThanOrEqualTo(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN_OR_EQUAL, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeBetween(LocalDateTime startOfUpdateTime, LocalDateTime endOfUpdateTime){
       return withUpdateTime(Operator.BETWEEN, startOfUpdateTime, endOfUpdateTime);
    }
    public OrderItemRequest<T> withUpdateTimeBefore(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeBefore(Date updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeAfter(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeAfter(Date updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public OrderItemRequest<T> withUpdateTimeBetween(Date startOfUpdateTime, Date endOfUpdateTime){
       return withUpdateTime(Operator.BETWEEN, startOfUpdateTime, endOfUpdateTime);
    }




    public OrderItemRequest<T> filterByVersion(Long... version){
      if (version == null || version.length == 0) {
        throw new IllegalArgumentException("filterByVersion parameter version cannot be empty");
      }
      return appendSearchCriteria(createVersionCriteria(Operator.EQUAL, (Object[])version));
    }

    public OrderItemRequest<T> withVersion(Operator operator, Object... values){
       return appendSearchCriteria(createVersionCriteria(operator, values));
    }

    public OrderItemRequest<T> withVersionIsUnknown(){
       return withVersion(Operator.IS_NULL);
    }

    public OrderItemRequest<T> withVersionIsKnown(){
       return withVersion(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createVersionCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(OrderItem.VERSION_PROPERTY, operator, values);
    }

    public OrderItemRequest<T> withVersionIs(Long version){
       return withVersion(Operator.EQUAL, version);
    }

    public OrderItemRequest<T> withVersionIsNot(Long version){
       return withVersion(Operator.NOT_EQUAL, version);
    }

    public OrderItemRequest<T> withVersionIn(Long... version){
       return withVersion(Operator.IN, (Object[])version);
    }

    public OrderItemRequest<T> withVersionNotIn(Long... version){
       return withVersion(Operator.NOT_IN, (Object[])version);
    }
    public OrderItemRequest<T> withVersionGreaterThan(Long version){
       return withVersion(Operator.GREATER_THAN, version);
    }

    public OrderItemRequest<T> withVersionGreaterThanOrEqualTo(Long version){
       return withVersion(Operator.GREATER_THAN_OR_EQUAL, version);
    }

    public OrderItemRequest<T> withVersionLessThan(Long version){
       return withVersion(Operator.LESS_THAN, version);
    }

    public OrderItemRequest<T> withVersionLessThanOrEqualTo(Long version){
       return withVersion(Operator.LESS_THAN_OR_EQUAL, version);
    }

    public OrderItemRequest<T> withVersionBetween(Long startOfVersion, Long endOfVersion){
       return withVersion(Operator.BETWEEN, startOfVersion, endOfVersion);
    }



    public OrderItemRequest<T> count(){
        super.count();
        setPageCountOperation(io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.NAMED_COUNT, "count", null, null));
        return this;
    }
    public OrderItemRequest<T> countAs(String retName){
        super.count(retName);
        setPageCountOperation(io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.NAMED_COUNT, "countAs", retName, null));
        return this;
    }
    public OrderItemRequest minQuantity(){
        return minQuantityAs(prefix("minOf",OrderItem.QUANTITY_PROPERTY));
    }

    public OrderItemRequest minQuantityAs(String retName){
        super.min(retName, OrderItem.QUANTITY_PROPERTY);
        return this;
    }
    public OrderItemRequest maxQuantity(){
        return maxQuantityAs(prefix("maxOf",OrderItem.QUANTITY_PROPERTY));
    }

    public OrderItemRequest maxQuantityAs(String retName){
        super.max(retName, OrderItem.QUANTITY_PROPERTY);
        return this;
    }
    public OrderItemRequest sumQuantity(){
        return sumQuantityAs(prefix("sumOf",OrderItem.QUANTITY_PROPERTY));
    }

    public OrderItemRequest sumQuantityAs(String retName){
        super.sum(retName, OrderItem.QUANTITY_PROPERTY);
        return this;
    }
    public OrderItemRequest avgQuantity(){
        return avgQuantityAs(prefix("avgOf",OrderItem.QUANTITY_PROPERTY));
    }

    public OrderItemRequest avgQuantityAs(String retName){
        super.avg(retName, OrderItem.QUANTITY_PROPERTY);
        return this;
    }
    public OrderItemRequest standardDeviationQuantity(){
        return standardDeviationQuantityAs(prefix("standardDeviationOf",OrderItem.QUANTITY_PROPERTY));
    }

    public OrderItemRequest standardDeviationQuantityAs(String retName){
        super.standardDeviation(retName, OrderItem.QUANTITY_PROPERTY);
        return this;
    }
    public OrderItemRequest squareRootOfPopulationStandardDeviationQuantity(){
        return squareRootOfPopulationStandardDeviationQuantityAs(prefix("squareRootOfPopulationStandardDeviationOf",OrderItem.QUANTITY_PROPERTY));
    }

    public OrderItemRequest squareRootOfPopulationStandardDeviationQuantityAs(String retName){
        super.squareRootOfPopulationStandardDeviation(retName, OrderItem.QUANTITY_PROPERTY);
        return this;
    }
    public OrderItemRequest sampleVarianceQuantity(){
        return sampleVarianceQuantityAs(prefix("sampleVarianceOf",OrderItem.QUANTITY_PROPERTY));
    }

    public OrderItemRequest sampleVarianceQuantityAs(String retName){
        super.sampleVariance(retName, OrderItem.QUANTITY_PROPERTY);
        return this;
    }
    public OrderItemRequest samplePopulationVarianceQuantity(){
        return samplePopulationVarianceQuantityAs(prefix("samplePopulationVarianceOf",OrderItem.QUANTITY_PROPERTY));
    }

    public OrderItemRequest samplePopulationVarianceQuantityAs(String retName){
        super.samplePopulationVariance(retName, OrderItem.QUANTITY_PROPERTY);
        return this;
    }
    public OrderItemRequest minUnitPriceMinor(){
        return minUnitPriceMinorAs(prefix("minOf",OrderItem.UNIT_PRICE_MINOR_PROPERTY));
    }

    public OrderItemRequest minUnitPriceMinorAs(String retName){
        super.min(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest maxUnitPriceMinor(){
        return maxUnitPriceMinorAs(prefix("maxOf",OrderItem.UNIT_PRICE_MINOR_PROPERTY));
    }

    public OrderItemRequest maxUnitPriceMinorAs(String retName){
        super.max(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest sumUnitPriceMinor(){
        return sumUnitPriceMinorAs(prefix("sumOf",OrderItem.UNIT_PRICE_MINOR_PROPERTY));
    }

    public OrderItemRequest sumUnitPriceMinorAs(String retName){
        super.sum(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest avgUnitPriceMinor(){
        return avgUnitPriceMinorAs(prefix("avgOf",OrderItem.UNIT_PRICE_MINOR_PROPERTY));
    }

    public OrderItemRequest avgUnitPriceMinorAs(String retName){
        super.avg(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest standardDeviationUnitPriceMinor(){
        return standardDeviationUnitPriceMinorAs(prefix("standardDeviationOf",OrderItem.UNIT_PRICE_MINOR_PROPERTY));
    }

    public OrderItemRequest standardDeviationUnitPriceMinorAs(String retName){
        super.standardDeviation(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest squareRootOfPopulationStandardDeviationUnitPriceMinor(){
        return squareRootOfPopulationStandardDeviationUnitPriceMinorAs(prefix("squareRootOfPopulationStandardDeviationOf",OrderItem.UNIT_PRICE_MINOR_PROPERTY));
    }

    public OrderItemRequest squareRootOfPopulationStandardDeviationUnitPriceMinorAs(String retName){
        super.squareRootOfPopulationStandardDeviation(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest sampleVarianceUnitPriceMinor(){
        return sampleVarianceUnitPriceMinorAs(prefix("sampleVarianceOf",OrderItem.UNIT_PRICE_MINOR_PROPERTY));
    }

    public OrderItemRequest sampleVarianceUnitPriceMinorAs(String retName){
        super.sampleVariance(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest samplePopulationVarianceUnitPriceMinor(){
        return samplePopulationVarianceUnitPriceMinorAs(prefix("samplePopulationVarianceOf",OrderItem.UNIT_PRICE_MINOR_PROPERTY));
    }

    public OrderItemRequest samplePopulationVarianceUnitPriceMinorAs(String retName){
        super.samplePopulationVariance(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest minLineTotalMinor(){
        return minLineTotalMinorAs(prefix("minOf",OrderItem.LINE_TOTAL_MINOR_PROPERTY));
    }

    public OrderItemRequest minLineTotalMinorAs(String retName){
        super.min(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest maxLineTotalMinor(){
        return maxLineTotalMinorAs(prefix("maxOf",OrderItem.LINE_TOTAL_MINOR_PROPERTY));
    }

    public OrderItemRequest maxLineTotalMinorAs(String retName){
        super.max(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest sumLineTotalMinor(){
        return sumLineTotalMinorAs(prefix("sumOf",OrderItem.LINE_TOTAL_MINOR_PROPERTY));
    }

    public OrderItemRequest sumLineTotalMinorAs(String retName){
        super.sum(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest avgLineTotalMinor(){
        return avgLineTotalMinorAs(prefix("avgOf",OrderItem.LINE_TOTAL_MINOR_PROPERTY));
    }

    public OrderItemRequest avgLineTotalMinorAs(String retName){
        super.avg(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest standardDeviationLineTotalMinor(){
        return standardDeviationLineTotalMinorAs(prefix("standardDeviationOf",OrderItem.LINE_TOTAL_MINOR_PROPERTY));
    }

    public OrderItemRequest standardDeviationLineTotalMinorAs(String retName){
        super.standardDeviation(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest squareRootOfPopulationStandardDeviationLineTotalMinor(){
        return squareRootOfPopulationStandardDeviationLineTotalMinorAs(prefix("squareRootOfPopulationStandardDeviationOf",OrderItem.LINE_TOTAL_MINOR_PROPERTY));
    }

    public OrderItemRequest squareRootOfPopulationStandardDeviationLineTotalMinorAs(String retName){
        super.squareRootOfPopulationStandardDeviation(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest sampleVarianceLineTotalMinor(){
        return sampleVarianceLineTotalMinorAs(prefix("sampleVarianceOf",OrderItem.LINE_TOTAL_MINOR_PROPERTY));
    }

    public OrderItemRequest sampleVarianceLineTotalMinorAs(String retName){
        super.sampleVariance(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest samplePopulationVarianceLineTotalMinor(){
        return samplePopulationVarianceLineTotalMinorAs(prefix("samplePopulationVarianceOf",OrderItem.LINE_TOTAL_MINOR_PROPERTY));
    }

    public OrderItemRequest samplePopulationVarianceLineTotalMinorAs(String retName){
        super.samplePopulationVariance(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
        return this;
    }
    public OrderItemRequest<T> groupByCustomerOrderWithDetails(){
       return groupByCustomerOrderWithDetails(Q.customerOrders().unlimited());
    }

    public OrderItemRequest<T> groupByCustomerOrderWithDetails(CustomerOrderRequest subRequest){
       aggregate(OrderItem.CUSTOMER_ORDER_PROPERTY, subRequest);
       return this;
    }










    public OrderItemRequest<T> groupById(){
       groupBy(OrderItem.ID_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByIdAs(String retName){
       groupBy(retName, OrderItem.ID_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByIdWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.ID_PROPERTY, function);
       return this;
    }
    public OrderItemRequest<T> groupByCustomerOrderWith(CustomerOrderRequest subRequest){
       groupBy(OrderItem.CUSTOMER_ORDER_PROPERTY, subRequest);
       return this;
    }
    public OrderItemRequest<T> groupByCustomerOrder(){
       groupBy(OrderItem.CUSTOMER_ORDER_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByCustomerOrderAs(String retName){
       groupBy(retName, OrderItem.CUSTOMER_ORDER_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByCustomerOrderWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.CUSTOMER_ORDER_PROPERTY, function);
       return this;
    }

    public OrderItemRequest<T> groupBySkuCode(){
       groupBy(OrderItem.SKU_CODE_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupBySkuCodeAs(String retName){
       groupBy(retName, OrderItem.SKU_CODE_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupBySkuCodeWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.SKU_CODE_PROPERTY, function);
       return this;
    }

    public OrderItemRequest<T> groupByProductName(){
       groupBy(OrderItem.PRODUCT_NAME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByProductNameAs(String retName){
       groupBy(retName, OrderItem.PRODUCT_NAME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByProductNameWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.PRODUCT_NAME_PROPERTY, function);
       return this;
    }

    public OrderItemRequest<T> groupByQuantity(){
       groupBy(OrderItem.QUANTITY_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByQuantityAs(String retName){
       groupBy(retName, OrderItem.QUANTITY_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByQuantityWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.QUANTITY_PROPERTY, function);
       return this;
    }

    public OrderItemRequest<T> groupByUnitPriceMinor(){
       groupBy(OrderItem.UNIT_PRICE_MINOR_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByUnitPriceMinorAs(String retName){
       groupBy(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByUnitPriceMinorWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.UNIT_PRICE_MINOR_PROPERTY, function);
       return this;
    }

    public OrderItemRequest<T> groupByLineTotalMinor(){
       groupBy(OrderItem.LINE_TOTAL_MINOR_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByLineTotalMinorAs(String retName){
       groupBy(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByLineTotalMinorWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.LINE_TOTAL_MINOR_PROPERTY, function);
       return this;
    }

    public OrderItemRequest<T> groupByCreateTime(){
       groupBy(OrderItem.CREATE_TIME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByCreateTimeAs(String retName){
       groupBy(retName, OrderItem.CREATE_TIME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByCreateTimeWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.CREATE_TIME_PROPERTY, function);
       return this;
    }

    public OrderItemRequest<T> groupByUpdateTime(){
       groupBy(OrderItem.UPDATE_TIME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByUpdateTimeAs(String retName){
       groupBy(retName, OrderItem.UPDATE_TIME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByUpdateTimeWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.UPDATE_TIME_PROPERTY, function);
       return this;
    }

    public OrderItemRequest<T> groupByVersion(){
       groupBy(OrderItem.VERSION_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByVersionAs(String retName){
       groupBy(retName, OrderItem.VERSION_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> groupByVersionWithFunction(String retName, AggrFunction function){
       groupBy(retName, OrderItem.VERSION_PROPERTY, function);
       return this;
    }



    public OrderItemRequest<T> orderByIdAscending(){
       addOrderByAscending(OrderItem.ID_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByIdDescending(){
       addOrderByDescending(OrderItem.ID_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByCustomerOrderAscending(){
       addOrderByAscending(OrderItem.CUSTOMER_ORDER_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByCustomerOrderDescending(){
       addOrderByDescending(OrderItem.CUSTOMER_ORDER_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderBySkuCodeAscending(){
       addOrderByAscending(OrderItem.SKU_CODE_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderBySkuCodeDescending(){
       addOrderByDescending(OrderItem.SKU_CODE_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> orderBySkuCodeAscendingUsingGBK(){
       addOrderByAscendingUsingGBK(OrderItem.SKU_CODE_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderBySkuCodeDescendingUsingGBK(){
       addOrderByDescendingUsingGBK(OrderItem.SKU_CODE_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> orderByProductNameAscending(){
       addOrderByAscending(OrderItem.PRODUCT_NAME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByProductNameDescending(){
       addOrderByDescending(OrderItem.PRODUCT_NAME_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> orderByProductNameAscendingUsingGBK(){
       addOrderByAscendingUsingGBK(OrderItem.PRODUCT_NAME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByProductNameDescendingUsingGBK(){
       addOrderByDescendingUsingGBK(OrderItem.PRODUCT_NAME_PROPERTY);
       return this;
    }
    public OrderItemRequest<T> orderByQuantityAscending(){
       addOrderByAscending(OrderItem.QUANTITY_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByQuantityDescending(){
       addOrderByDescending(OrderItem.QUANTITY_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByUnitPriceMinorAscending(){
       addOrderByAscending(OrderItem.UNIT_PRICE_MINOR_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByUnitPriceMinorDescending(){
       addOrderByDescending(OrderItem.UNIT_PRICE_MINOR_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByLineTotalMinorAscending(){
       addOrderByAscending(OrderItem.LINE_TOTAL_MINOR_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByLineTotalMinorDescending(){
       addOrderByDescending(OrderItem.LINE_TOTAL_MINOR_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByCreateTimeAscending(){
       addOrderByAscending(OrderItem.CREATE_TIME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByCreateTimeDescending(){
       addOrderByDescending(OrderItem.CREATE_TIME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByUpdateTimeAscending(){
       addOrderByAscending(OrderItem.UPDATE_TIME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByUpdateTimeDescending(){
       addOrderByDescending(OrderItem.UPDATE_TIME_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByVersionAscending(){
       addOrderByAscending(OrderItem.VERSION_PROPERTY);
       return this;
    }

    public OrderItemRequest<T> orderByVersionDescending(){
       addOrderByDescending(OrderItem.VERSION_PROPERTY);
       return this;
    }


    public CustomerOrderRequest rollUpToCustomerOrder(){
       CustomerOrderRequest customerOrder = Q.customerOrders().unlimited();
       this.withCustomerOrderMatching(customerOrder)
           .groupByCustomerOrderWith(customerOrder);
       return customerOrder;
    }










   public OrderItemRequest<T> facetByCustomerOrderAs(String facetName, CustomerOrderRequest customerOrder){
       return facetByCustomerOrderAs(facetName, customerOrder, true);
   }

   public OrderItemRequest<T> facetByCustomerOrderAs(String facetName, CustomerOrderRequest customerOrder, boolean includeAllFacets){
       addFacet(facetName, OrderItem.CUSTOMER_ORDER_PROPERTY, customerOrder, includeAllFacets,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.FACET, "facetByCustomerOrderAs", facetName, OrderItem.CUSTOMER_ORDER_PROPERTY));
       return this;
   }


    /**
     * get topN records
     * @param topN  records number
     */
    public OrderItemRequest<T> top(int topN) {
        super.top(topN);
        return this;
    }

    /** Cross-runtime bounded-query alias. */
    public OrderItemRequest<T> limit(int limit) {
        return top(limit);
    }

    /**
     * get records from offset(inclusive) to offset+size(exclusive)
     * @param offset record offset
     * @param size records number
     */
    public OrderItemRequest<T> offset(int offset, int size) {
        super.offset(offset, size);
        return this;
    }

    /**
     * retrieve all records
     */
    public OrderItemRequest<T> unlimited() {
        super.unlimited();
        return this;
    }

    /**
     * get records of one page
     * @param pageNumber page number(1-based)
     * @param pageSize page size
     */
    public OrderItemRequest<T> page(int pageNumber, int pageSize) {
        int offset = (pageNumber - 1) * pageSize;
        return offset(offset, pageSize);
   }

    /**
     * get records of one page, default page size is 10
     * @param pageNumber page number(1-based)
     */
    public OrderItemRequest<T> page(int pageNumber) {
        return page(pageNumber, 10);
   }
}