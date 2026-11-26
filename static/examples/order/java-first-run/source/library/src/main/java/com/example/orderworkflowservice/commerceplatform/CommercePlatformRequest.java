
package com.example.orderworkflowservice.commerceplatform;

import com.example.orderworkflowservice.Q;
import com.example.orderworkflowservice.customerorder.CustomerOrder;
import com.example.orderworkflowservice.customerorder.CustomerOrderRequest;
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

public class CommercePlatformRequest<T extends CommercePlatform> extends BaseRequest<T> {

    /**
     * @deprecated AI agents and business code must use the generated Q facade
     *             instead of constructing request builders directly.
     */
    @Deprecated
    @SuppressWarnings("unchecked")
    public CommercePlatformRequest(Class<T> returnType){
        this(returnType, () -> (T) new CommercePlatform());
    }

    protected CommercePlatformRequest(Class<T> returnType, java.util.function.Supplier<? extends T> factory){
        super(returnType, factory);
        selectId();
        selectVersion();
    }

    public CommercePlatformRequest<T> comment(String comment){
         super.internalComment(comment);
         return this;
    }

    // purpose() 继承自 BaseRequest，返回 ExecutableRequest（终结方法）

    public CommercePlatformRequest<T> returnType(Class<? extends T> returnType){
        super.setReturnType(returnType);
        return this;
    }

    public CommercePlatformRequest<T> enableAggregationCache(long cacheExpiredMillis){
        super.enableAggregationCache();
        super.aggregateCacheTime(cacheExpiredMillis);
        return this;
    }

    public CommercePlatformRequest<T> enableAggregationCache(){
        return enableAggregationCache(0l);
    }


    public CommercePlatformRequest<T> propagateAggregationCache(long cacheExpiredMillis){
        super.propagateAggregationCache(cacheExpiredMillis);
        return this;
    }

    /**
     * Accept best-effort stateful seek optimization for browsing consecutive pages.
     * Do not use this for business processing that must visit every row exactly once.
     */
    public CommercePlatformRequest<T> optimizeForContinuousPageFetch(){
        super.optimizeForContinuousPageFetch();
        return this;
    }

    public CommercePlatformRequest<T> optimizeForContinuousPageFetch(String namespace, int ttlSeconds){
        super.optimizeForContinuousPageFetch(namespace, ttlSeconds);
        return this;
    }

    public CommercePlatformRequest<T> optimizePaginationWithIdSet(){
        super.optimizePaginationWithIdSet();
        return this;
    }

    public CommercePlatformRequest<T> optimizePaginationWithIdSet(
            String namespace, int ttlSeconds, int maxIds){
        super.optimizePaginationWithIdSet(namespace, ttlSeconds, maxIds);
        return this;
    }

    public CommercePlatformRequest<T> topNProbeParentThreshold(int threshold){
        super.topNProbeParentThreshold(threshold);
        return this;
    }

    public CommercePlatformRequest<T> appendSearchCriteria(SearchCriteria searchCriteria){
        return (CommercePlatformRequest<T>)super.appendSearchCriteria(searchCriteria);
    }

    public CommercePlatformRequest<T> filter(String property1, Operator operator, String property2){
        return appendSearchCriteria(new TwoOperatorCriteria(operator, new PropertyReference(property1), new PropertyReference(property2)));
    }


    public CommercePlatformRequest<T> matchingAnyOf(CommercePlatformRequest commercePlatform){
        super.internalMatchAny(commercePlatform);
        return this;
    }

    public CommercePlatformRequest<T> enhanceChildrenIfNeeded(){
        return this;
    }

    public CommercePlatformRequest<T> withDeletedRows(){
        super.withDeletedRows();
        return this;
    }

    public CommercePlatformRequest<T> deletedRowsOnly(){
        super.deletedRowsOnly();
        return this;
    }

    public CommercePlatformRequest<T> selectSelf(){
        super.selectSelf();
        return selectId().selectName().selectCreateTime().selectUpdateTime().selectVersion();
    }

    public CommercePlatformRequest<T> selectSelfFields(){
        return selectSelf();
    }

    public CommercePlatformRequest<T> selectSelfWithoutParent(){
        selectId();
        selectVersion();
        selectProperty(CommercePlatform.ID_PROPERTY);
        selectProperty(CommercePlatform.NAME_PROPERTY);
        selectProperty(CommercePlatform.CREATE_TIME_PROPERTY);
        selectProperty(CommercePlatform.UPDATE_TIME_PROPERTY);
        selectProperty(CommercePlatform.VERSION_PROPERTY);
        return this;
    }

    public CommercePlatformRequest<T> selectAll(){
        super.selectAll();
        return selectId().selectName().selectCreateTime().selectUpdateTime().selectVersion();
    }

    public CommercePlatformRequest<T> selectChildren(){
        super.selectAny();
        selectOrderStatusList().selectCustomerOrderList();
        return selectId().selectName().selectCreateTime().selectUpdateTime().selectVersion();
    }


    public CommercePlatformRequest<T> selectId(){
       selectProperty(CommercePlatform.ID_PROPERTY);
       return this;
    }

    /**
     * fill the id with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  id) to fetch id property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CommercePlatformRequest<T> unselectId(){
       unselectProperty(CommercePlatform.ID_PROPERTY);
       return this;
    }
    public CommercePlatformRequest<T> selectName(){
       selectProperty(CommercePlatform.NAME_PROPERTY);
       return this;
    }

    /**
     * fill the name with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  name) to fetch name property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CommercePlatformRequest<T> unselectName(){
       unselectProperty(CommercePlatform.NAME_PROPERTY);
       return this;
    }
    public CommercePlatformRequest<T> selectCreateTime(){
       selectProperty(CommercePlatform.CREATE_TIME_PROPERTY);
       return this;
    }

    /**
     * fill the createTime with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  createTime) to fetch createTime property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CommercePlatformRequest<T> unselectCreateTime(){
       unselectProperty(CommercePlatform.CREATE_TIME_PROPERTY);
       return this;
    }
    public CommercePlatformRequest<T> selectUpdateTime(){
       selectProperty(CommercePlatform.UPDATE_TIME_PROPERTY);
       return this;
    }

    /**
     * fill the updateTime with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  updateTime) to fetch updateTime property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CommercePlatformRequest<T> unselectUpdateTime(){
       unselectProperty(CommercePlatform.UPDATE_TIME_PROPERTY);
       return this;
    }
    public CommercePlatformRequest<T> selectVersion(){
       selectProperty(CommercePlatform.VERSION_PROPERTY);
       return this;
    }

    /**
     * fill the version with customized rawSqlSegment, TEAQL uses ({rawSqlSegment} AS  version) to fetch version property.
     * @param rawSqlSegment  customized rawSqlSegment
     */




    public CommercePlatformRequest<T> unselectVersion(){
       unselectProperty(CommercePlatform.VERSION_PROPERTY);
       return this;
    }
    public CommercePlatformRequest<T> selectOrderStatusList(){
       return selectOrderStatusListWith(Q.orderStatuses().selectSelf());
    }

    public CommercePlatformRequest<T> selectOrderStatusListWith(OrderStatusRequest orderStatusList){
       enhanceRelation(CommercePlatform.ORDER_STATUS_LIST_PROPERTY, orderStatusList,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_SELECT, "selectOrderStatusListWith", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
       return this;
    }
    public CommercePlatformRequest<T> selectCustomerOrderList(){
       return selectCustomerOrderListWith(Q.customerOrders().selectSelf());
    }

    public CommercePlatformRequest<T> selectCustomerOrderListWith(CustomerOrderRequest customerOrderList){
       enhanceRelation(CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY, customerOrderList,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_SELECT, "selectCustomerOrderListWith", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
       return this;
    }

    public CommercePlatformRequest<T> withId(Operator operator, Object... values){
       return appendSearchCriteria(createIdCriteria(operator, values));
    }

    public SearchCriteria createIdCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CommercePlatform.ID_PROPERTY, operator, values);
    }

    public CommercePlatformRequest<T> withIdIsNot(Long id){
       return withId(Operator.NOT_EQUAL, id);
    }

    public CommercePlatformRequest<T> withIdIn(Long... id){
       return withId(Operator.IN, (Object[])id);
    }

    public CommercePlatformRequest<T> withIdNotIn(Long... id){
       return withId(Operator.NOT_IN, (Object[])id);
    }
    public CommercePlatformRequest<T> withIdIs(Long id){
       return withId(Operator.EQUAL, id);
    }



    public CommercePlatformRequest<T> filterByName(String... name){
      if (name == null || name.length == 0) {
        throw new IllegalArgumentException("filterByName parameter name cannot be empty");
      }
      return appendSearchCriteria(createNameCriteria(Operator.EQUAL, (Object[])name));
    }

    public CommercePlatformRequest<T> withName(Operator operator, Object... values){
       return appendSearchCriteria(createNameCriteria(operator, values));
    }

    public CommercePlatformRequest<T> withNameIsUnknown(){
       return withName(Operator.IS_NULL);
    }

    public CommercePlatformRequest<T> withNameIsKnown(){
       return withName(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createNameCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CommercePlatform.NAME_PROPERTY, operator, values);
    }

    public CommercePlatformRequest<T> withNameIsNot(String name){
       return withName(Operator.NOT_EQUAL, name);
    }

    public CommercePlatformRequest<T> withNameIn(String... name){
       return withName(Operator.IN, (Object[])name);
    }

    public CommercePlatformRequest<T> withNameNotIn(String... name){
       return withName(Operator.NOT_IN, (Object[])name);
    }
    public CommercePlatformRequest<T> withNameGreaterThan(String name){
       return withName(Operator.GREATER_THAN, name);
    }

    public CommercePlatformRequest<T> withNameGreaterThanOrEqualTo(String name){
       return withName(Operator.GREATER_THAN_OR_EQUAL, name);
    }

    public CommercePlatformRequest<T> withNameLessThan(String name){
       return withName(Operator.LESS_THAN, name);
    }

    public CommercePlatformRequest<T> withNameLessThanOrEqualTo(String name){
       return withName(Operator.LESS_THAN_OR_EQUAL, name);
    }

    public CommercePlatformRequest<T> withNameBetween(String startOfName, String endOfName){
       return withName(Operator.BETWEEN, startOfName, endOfName);
    }
    public CommercePlatformRequest<T> withNameStartingWith(String name){
       return withName(Operator.BEGIN_WITH, name);
    }
    public CommercePlatformRequest<T> withNameContaining(String name){
       return withName(Operator.CONTAIN, name);
    }

    public CommercePlatformRequest<T> withNameNotContaining(String name){
       return withName(Operator.NOT_CONTAIN, name);
    }

    public CommercePlatformRequest<T> withNameNotStartingWith(String name){
       return withName(Operator.NOT_BEGIN_WITH, name);
    }

    public CommercePlatformRequest<T> withNameEndingWith(String name){
       return withName(Operator.END_WITH, name);
    }

    public CommercePlatformRequest<T> withNameNotEndingWith(String name){
       return withName(Operator.NOT_END_WITH, name);
    }

    public CommercePlatformRequest<T> withNameIs(String name){
       return withName(Operator.EQUAL, name);
    }

    public CommercePlatformRequest<T> withNameSoundingLike(String name){
       return withName(Operator.SOUNDS_LIKE, name);
    }



    public CommercePlatformRequest<T> filterByCreateTime(LocalDateTime... createTime){
      if (createTime == null || createTime.length == 0) {
        throw new IllegalArgumentException("filterByCreateTime parameter createTime cannot be empty");
      }
      return appendSearchCriteria(createCreateTimeCriteria(Operator.EQUAL, (Object[])createTime));
    }

    public CommercePlatformRequest<T> withCreateTime(Operator operator, Object... values){
       return appendSearchCriteria(createCreateTimeCriteria(operator, values));
    }

    public CommercePlatformRequest<T> withCreateTimeIsUnknown(){
       return withCreateTime(Operator.IS_NULL);
    }

    public CommercePlatformRequest<T> withCreateTimeIsKnown(){
       return withCreateTime(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createCreateTimeCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CommercePlatform.CREATE_TIME_PROPERTY, operator, values);
    }

    public CommercePlatformRequest<T> withCreateTimeIs(LocalDateTime createTime){
       return withCreateTime(Operator.EQUAL, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeIsNot(LocalDateTime createTime){
       return withCreateTime(Operator.NOT_EQUAL, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeIn(LocalDateTime... createTime){
       return withCreateTime(Operator.IN, (Object[])createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeNotIn(LocalDateTime... createTime){
       return withCreateTime(Operator.NOT_IN, (Object[])createTime);
    }
    public CommercePlatformRequest<T> withCreateTimeGreaterThan(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeGreaterThanOrEqualTo(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN_OR_EQUAL, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeLessThan(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeLessThanOrEqualTo(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN_OR_EQUAL, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeBetween(LocalDateTime startOfCreateTime, LocalDateTime endOfCreateTime){
       return withCreateTime(Operator.BETWEEN, startOfCreateTime, endOfCreateTime);
    }
    public CommercePlatformRequest<T> withCreateTimeBefore(LocalDateTime createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeBefore(Date createTime){
       return withCreateTime(Operator.LESS_THAN, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeAfter(LocalDateTime createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeAfter(Date createTime){
       return withCreateTime(Operator.GREATER_THAN, createTime);
    }

    public CommercePlatformRequest<T> withCreateTimeBetween(Date startOfCreateTime, Date endOfCreateTime){
       return withCreateTime(Operator.BETWEEN, startOfCreateTime, endOfCreateTime);
    }




    public CommercePlatformRequest<T> filterByUpdateTime(LocalDateTime... updateTime){
      if (updateTime == null || updateTime.length == 0) {
        throw new IllegalArgumentException("filterByUpdateTime parameter updateTime cannot be empty");
      }
      return appendSearchCriteria(createUpdateTimeCriteria(Operator.EQUAL, (Object[])updateTime));
    }

    public CommercePlatformRequest<T> withUpdateTime(Operator operator, Object... values){
       return appendSearchCriteria(createUpdateTimeCriteria(operator, values));
    }

    public CommercePlatformRequest<T> withUpdateTimeIsUnknown(){
       return withUpdateTime(Operator.IS_NULL);
    }

    public CommercePlatformRequest<T> withUpdateTimeIsKnown(){
       return withUpdateTime(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createUpdateTimeCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CommercePlatform.UPDATE_TIME_PROPERTY, operator, values);
    }

    public CommercePlatformRequest<T> withUpdateTimeIs(LocalDateTime updateTime){
       return withUpdateTime(Operator.EQUAL, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeIsNot(LocalDateTime updateTime){
       return withUpdateTime(Operator.NOT_EQUAL, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeIn(LocalDateTime... updateTime){
       return withUpdateTime(Operator.IN, (Object[])updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeNotIn(LocalDateTime... updateTime){
       return withUpdateTime(Operator.NOT_IN, (Object[])updateTime);
    }
    public CommercePlatformRequest<T> withUpdateTimeGreaterThan(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeGreaterThanOrEqualTo(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN_OR_EQUAL, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeLessThan(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeLessThanOrEqualTo(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN_OR_EQUAL, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeBetween(LocalDateTime startOfUpdateTime, LocalDateTime endOfUpdateTime){
       return withUpdateTime(Operator.BETWEEN, startOfUpdateTime, endOfUpdateTime);
    }
    public CommercePlatformRequest<T> withUpdateTimeBefore(LocalDateTime updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeBefore(Date updateTime){
       return withUpdateTime(Operator.LESS_THAN, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeAfter(LocalDateTime updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeAfter(Date updateTime){
       return withUpdateTime(Operator.GREATER_THAN, updateTime);
    }

    public CommercePlatformRequest<T> withUpdateTimeBetween(Date startOfUpdateTime, Date endOfUpdateTime){
       return withUpdateTime(Operator.BETWEEN, startOfUpdateTime, endOfUpdateTime);
    }




    public CommercePlatformRequest<T> filterByVersion(Long... version){
      if (version == null || version.length == 0) {
        throw new IllegalArgumentException("filterByVersion parameter version cannot be empty");
      }
      return appendSearchCriteria(createVersionCriteria(Operator.EQUAL, (Object[])version));
    }

    public CommercePlatformRequest<T> withVersion(Operator operator, Object... values){
       return appendSearchCriteria(createVersionCriteria(operator, values));
    }

    public CommercePlatformRequest<T> withVersionIsUnknown(){
       return withVersion(Operator.IS_NULL);
    }

    public CommercePlatformRequest<T> withVersionIsKnown(){
       return withVersion(Operator.IS_NOT_NULL);
    }

    public SearchCriteria createVersionCriteria(Operator operator, Object... values) {
        return createBasicSearchCriteria(CommercePlatform.VERSION_PROPERTY, operator, values);
    }

    public CommercePlatformRequest<T> withVersionIs(Long version){
       return withVersion(Operator.EQUAL, version);
    }

    public CommercePlatformRequest<T> withVersionIsNot(Long version){
       return withVersion(Operator.NOT_EQUAL, version);
    }

    public CommercePlatformRequest<T> withVersionIn(Long... version){
       return withVersion(Operator.IN, (Object[])version);
    }

    public CommercePlatformRequest<T> withVersionNotIn(Long... version){
       return withVersion(Operator.NOT_IN, (Object[])version);
    }
    public CommercePlatformRequest<T> withVersionGreaterThan(Long version){
       return withVersion(Operator.GREATER_THAN, version);
    }

    public CommercePlatformRequest<T> withVersionGreaterThanOrEqualTo(Long version){
       return withVersion(Operator.GREATER_THAN_OR_EQUAL, version);
    }

    public CommercePlatformRequest<T> withVersionLessThan(Long version){
       return withVersion(Operator.LESS_THAN, version);
    }

    public CommercePlatformRequest<T> withVersionLessThanOrEqualTo(Long version){
       return withVersion(Operator.LESS_THAN_OR_EQUAL, version);
    }

    public CommercePlatformRequest<T> withVersionBetween(Long startOfVersion, Long endOfVersion){
       return withVersion(Operator.BETWEEN, startOfVersion, endOfVersion);
    }


    public CommercePlatformRequest<T> withOrderStatusListMatching(OrderStatusRequest orderStatusRequest){
        return appendSearchCriteria(new SubQuerySearchCriteria(CommercePlatform.ID_PROPERTY, orderStatusRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY));
    }

    public CommercePlatformRequest<T> withoutOrderStatusListMatching(OrderStatusRequest orderStatusRequest){
        return appendSearchCriteria(SearchCriteria.not(new SubQuerySearchCriteria(CommercePlatform.ID_PROPERTY, orderStatusRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY)));
    }

    public CommercePlatformRequest<T> haveOrderStatuses(){
        return withOrderStatusListMatching(Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> haveNoOrderStatuses(){
        return withoutOrderStatusListMatching(Q.orderStatuses().unlimited());
    }
    public CommercePlatformRequest<T> withCustomerOrderListMatching(CustomerOrderRequest customerOrderRequest){
        return appendSearchCriteria(new SubQuerySearchCriteria(CommercePlatform.ID_PROPERTY, customerOrderRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY));
    }

    public CommercePlatformRequest<T> withoutCustomerOrderListMatching(CustomerOrderRequest customerOrderRequest){
        return appendSearchCriteria(SearchCriteria.not(new SubQuerySearchCriteria(CommercePlatform.ID_PROPERTY, customerOrderRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY)));
    }

    public CommercePlatformRequest<T> haveCustomerOrders(){
        return withCustomerOrderListMatching(Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> haveNoCustomerOrders(){
        return withoutCustomerOrderListMatching(Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> count(){
        super.count();
        setPageCountOperation(io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.NAMED_COUNT, "count", null, null));
        return this;
    }
    public CommercePlatformRequest<T> countAs(String retName){
        super.count(retName);
        setPageCountOperation(io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.NAMED_COUNT, "countAs", retName, null));
        return this;
    }
    public CommercePlatformRequest<T> groupByOrderStatusesWithDetails(OrderStatusRequest subRequest){
       aggregate(CommercePlatform.ORDER_STATUS_LIST_PROPERTY, subRequest);
       return this;
    }
    public CommercePlatformRequest<T> groupByCustomerOrdersWithDetails(CustomerOrderRequest subRequest){
       aggregate(CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY, subRequest);
       return this;
    }

    public CommercePlatformRequest<T> groupById(){
       groupBy(CommercePlatform.ID_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByIdAs(String retName){
       groupBy(retName, CommercePlatform.ID_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByIdWithFunction(String retName, AggrFunction function){
       groupBy(retName, CommercePlatform.ID_PROPERTY, function);
       return this;
    }

    public CommercePlatformRequest<T> groupByName(){
       groupBy(CommercePlatform.NAME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByNameAs(String retName){
       groupBy(retName, CommercePlatform.NAME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByNameWithFunction(String retName, AggrFunction function){
       groupBy(retName, CommercePlatform.NAME_PROPERTY, function);
       return this;
    }

    public CommercePlatformRequest<T> groupByCreateTime(){
       groupBy(CommercePlatform.CREATE_TIME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByCreateTimeAs(String retName){
       groupBy(retName, CommercePlatform.CREATE_TIME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByCreateTimeWithFunction(String retName, AggrFunction function){
       groupBy(retName, CommercePlatform.CREATE_TIME_PROPERTY, function);
       return this;
    }

    public CommercePlatformRequest<T> groupByUpdateTime(){
       groupBy(CommercePlatform.UPDATE_TIME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByUpdateTimeAs(String retName){
       groupBy(retName, CommercePlatform.UPDATE_TIME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByUpdateTimeWithFunction(String retName, AggrFunction function){
       groupBy(retName, CommercePlatform.UPDATE_TIME_PROPERTY, function);
       return this;
    }

    public CommercePlatformRequest<T> groupByVersion(){
       groupBy(CommercePlatform.VERSION_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByVersionAs(String retName){
       groupBy(retName, CommercePlatform.VERSION_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> groupByVersionWithFunction(String retName, AggrFunction function){
       groupBy(retName, CommercePlatform.VERSION_PROPERTY, function);
       return this;
    }



    public CommercePlatformRequest<T> orderByIdAscending(){
       addOrderByAscending(CommercePlatform.ID_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByIdDescending(){
       addOrderByDescending(CommercePlatform.ID_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByNameAscending(){
       addOrderByAscending(CommercePlatform.NAME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByNameDescending(){
       addOrderByDescending(CommercePlatform.NAME_PROPERTY);
       return this;
    }
    public CommercePlatformRequest<T> orderByNameAscendingUsingGBK(){
       addOrderByAscendingUsingGBK(CommercePlatform.NAME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByNameDescendingUsingGBK(){
       addOrderByDescendingUsingGBK(CommercePlatform.NAME_PROPERTY);
       return this;
    }
    public CommercePlatformRequest<T> orderByCreateTimeAscending(){
       addOrderByAscending(CommercePlatform.CREATE_TIME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByCreateTimeDescending(){
       addOrderByDescending(CommercePlatform.CREATE_TIME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByUpdateTimeAscending(){
       addOrderByAscending(CommercePlatform.UPDATE_TIME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByUpdateTimeDescending(){
       addOrderByDescending(CommercePlatform.UPDATE_TIME_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByVersionAscending(){
       addOrderByAscending(CommercePlatform.VERSION_PROPERTY);
       return this;
    }

    public CommercePlatformRequest<T> orderByVersionDescending(){
       addOrderByDescending(CommercePlatform.VERSION_PROPERTY);
       return this;
    }


    public CommercePlatformRequest<T> statsFromOrderStatusesAs(String name, OrderStatusRequest subRequest){
       return statsFromOrderStatusesAs(name, subRequest, false);
    }

    public CommercePlatformRequest<T> statsFromOrderStatusesAs(String name, OrderStatusRequest subRequest, boolean singleResult){
       addRelationAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY, singleResult,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "statsFromOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
       return this;
    }

    public CommercePlatformRequest<T> statsFromOrderStatuses(OrderStatusRequest subRequest){
       return statsFromOrderStatusesAs(REFINEMENTS, subRequest);
    }
    public CommercePlatformRequest<T> statsFromCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
       return statsFromCustomerOrdersAs(name, subRequest, false);
    }

    public CommercePlatformRequest<T> statsFromCustomerOrdersAs(String name, CustomerOrderRequest subRequest, boolean singleResult){
       addRelationAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY, singleResult,
           io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "statsFromCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
       return this;
    }

    public CommercePlatformRequest<T> statsFromCustomerOrders(CustomerOrderRequest subRequest){
       return statsFromCustomerOrdersAs(REFINEMENTS, subRequest);
    }
    public CommercePlatformRequest<T> countOrderStatuses(){
        addRelationCount("Count", Q.orderStatuses().unlimited(), OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> countOrderStatusesAs(String name){
        addRelationCount(name, Q.orderStatuses().unlimited(), OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> countOrderStatusesWith(String name, OrderStatusRequest subRequest){
        addRelationCount(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countOrderStatusesWith", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> countCustomerOrders(){
        addRelationCount("Count", Q.customerOrders().unlimited(), CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> countCustomerOrdersAs(String name){
        addRelationCount(name, Q.customerOrders().unlimited(), CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> countCustomerOrdersWith(String name, CustomerOrderRequest subRequest){
        addRelationCount(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.RELATION_COUNT, "countCustomerOrdersWith", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> minDisplayOrderOfOrderStatuses(){
        addRelationScalarAggregate("minDisplayOrderOfOrderStatuses", Q.orderStatuses().unlimited(),
            OrderStatus.COMMERCE_PLATFORM_PROPERTY, OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minDisplayOrderOfOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> minDisplayOrderOfOrderStatusesAs(String name){
        return minDisplayOrderOfOrderStatusesAs(name, Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> minDisplayOrderOfOrderStatusesAs(String name, OrderStatusRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minDisplayOrderOfOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> maxDisplayOrderOfOrderStatuses(){
        addRelationScalarAggregate("maxDisplayOrderOfOrderStatuses", Q.orderStatuses().unlimited(),
            OrderStatus.COMMERCE_PLATFORM_PROPERTY, OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxDisplayOrderOfOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> maxDisplayOrderOfOrderStatusesAs(String name){
        return maxDisplayOrderOfOrderStatusesAs(name, Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> maxDisplayOrderOfOrderStatusesAs(String name, OrderStatusRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxDisplayOrderOfOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> sumDisplayOrderOfOrderStatuses(){
        addRelationScalarAggregate("sumDisplayOrderOfOrderStatuses", Q.orderStatuses().unlimited(),
            OrderStatus.COMMERCE_PLATFORM_PROPERTY, OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumDisplayOrderOfOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> sumDisplayOrderOfOrderStatusesAs(String name){
        return sumDisplayOrderOfOrderStatusesAs(name, Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> sumDisplayOrderOfOrderStatusesAs(String name, OrderStatusRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumDisplayOrderOfOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> avgDisplayOrderOfOrderStatuses(){
        addRelationScalarAggregate("avgDisplayOrderOfOrderStatuses", Q.orderStatuses().unlimited(),
            OrderStatus.COMMERCE_PLATFORM_PROPERTY, OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgDisplayOrderOfOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> avgDisplayOrderOfOrderStatusesAs(String name){
        return avgDisplayOrderOfOrderStatusesAs(name, Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> avgDisplayOrderOfOrderStatusesAs(String name, OrderStatusRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgDisplayOrderOfOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> standardDeviationDisplayOrderOfOrderStatuses(){
        addRelationScalarAggregate("stdDevDisplayOrderOfOrderStatuses", Q.orderStatuses().unlimited(),
            OrderStatus.COMMERCE_PLATFORM_PROPERTY, OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationDisplayOrderOfOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> standardDeviationDisplayOrderOfOrderStatusesAs(String name){
        return standardDeviationDisplayOrderOfOrderStatusesAs(name, Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> standardDeviationDisplayOrderOfOrderStatusesAs(String name, OrderStatusRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationDisplayOrderOfOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> squareRootOfPopulationStandardDeviationDisplayOrderOfOrderStatuses(){
        addRelationScalarAggregate("stdDevPopDisplayOrderOfOrderStatuses", Q.orderStatuses().unlimited(),
            OrderStatus.COMMERCE_PLATFORM_PROPERTY, OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationDisplayOrderOfOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> squareRootOfPopulationStandardDeviationDisplayOrderOfOrderStatusesAs(String name){
        return squareRootOfPopulationStandardDeviationDisplayOrderOfOrderStatusesAs(name, Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> squareRootOfPopulationStandardDeviationDisplayOrderOfOrderStatusesAs(String name, OrderStatusRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationDisplayOrderOfOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> sampleVarianceDisplayOrderOfOrderStatuses(){
        addRelationScalarAggregate("varSampDisplayOrderOfOrderStatuses", Q.orderStatuses().unlimited(),
            OrderStatus.COMMERCE_PLATFORM_PROPERTY, OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceDisplayOrderOfOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> sampleVarianceDisplayOrderOfOrderStatusesAs(String name){
        return sampleVarianceDisplayOrderOfOrderStatusesAs(name, Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> sampleVarianceDisplayOrderOfOrderStatusesAs(String name, OrderStatusRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceDisplayOrderOfOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> samplePopulationVarianceDisplayOrderOfOrderStatuses(){
        addRelationScalarAggregate("varPopDisplayOrderOfOrderStatuses", Q.orderStatuses().unlimited(),
            OrderStatus.COMMERCE_PLATFORM_PROPERTY, OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceDisplayOrderOfOrderStatuses", null, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> samplePopulationVarianceDisplayOrderOfOrderStatusesAs(String name){
        return samplePopulationVarianceDisplayOrderOfOrderStatusesAs(name, Q.orderStatuses().unlimited());
    }

    public CommercePlatformRequest<T> samplePopulationVarianceDisplayOrderOfOrderStatusesAs(String name, OrderStatusRequest subRequest){
        addRelationScalarAggregate(name, subRequest, OrderStatus.COMMERCE_PLATFORM_PROPERTY,
            OrderStatus.DISPLAY_ORDER_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceDisplayOrderOfOrderStatusesAs", name, CommercePlatform.ORDER_STATUS_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> minTotalMinorOfCustomerOrders(){
        addRelationScalarAggregate("minTotalMinorOfCustomerOrders", Q.customerOrders().unlimited(),
            CustomerOrder.COMMERCE_PLATFORM_PROPERTY, CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minTotalMinorOfCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> minTotalMinorOfCustomerOrdersAs(String name){
        return minTotalMinorOfCustomerOrdersAs(name, Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> minTotalMinorOfCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
        addRelationScalarAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("min".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "minTotalMinorOfCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> maxTotalMinorOfCustomerOrders(){
        addRelationScalarAggregate("maxTotalMinorOfCustomerOrders", Q.customerOrders().unlimited(),
            CustomerOrder.COMMERCE_PLATFORM_PROPERTY, CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxTotalMinorOfCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> maxTotalMinorOfCustomerOrdersAs(String name){
        return maxTotalMinorOfCustomerOrdersAs(name, Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> maxTotalMinorOfCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
        addRelationScalarAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("max".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "maxTotalMinorOfCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> sumTotalMinorOfCustomerOrders(){
        addRelationScalarAggregate("sumTotalMinorOfCustomerOrders", Q.customerOrders().unlimited(),
            CustomerOrder.COMMERCE_PLATFORM_PROPERTY, CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumTotalMinorOfCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> sumTotalMinorOfCustomerOrdersAs(String name){
        return sumTotalMinorOfCustomerOrdersAs(name, Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> sumTotalMinorOfCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
        addRelationScalarAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("sum".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sumTotalMinorOfCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> avgTotalMinorOfCustomerOrders(){
        addRelationScalarAggregate("avgTotalMinorOfCustomerOrders", Q.customerOrders().unlimited(),
            CustomerOrder.COMMERCE_PLATFORM_PROPERTY, CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgTotalMinorOfCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> avgTotalMinorOfCustomerOrdersAs(String name){
        return avgTotalMinorOfCustomerOrdersAs(name, Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> avgTotalMinorOfCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
        addRelationScalarAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("avg".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "avgTotalMinorOfCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> standardDeviationTotalMinorOfCustomerOrders(){
        addRelationScalarAggregate("stdDevTotalMinorOfCustomerOrders", Q.customerOrders().unlimited(),
            CustomerOrder.COMMERCE_PLATFORM_PROPERTY, CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationTotalMinorOfCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> standardDeviationTotalMinorOfCustomerOrdersAs(String name){
        return standardDeviationTotalMinorOfCustomerOrdersAs(name, Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> standardDeviationTotalMinorOfCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
        addRelationScalarAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "standardDeviationTotalMinorOfCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> squareRootOfPopulationStandardDeviationTotalMinorOfCustomerOrders(){
        addRelationScalarAggregate("stdDevPopTotalMinorOfCustomerOrders", Q.customerOrders().unlimited(),
            CustomerOrder.COMMERCE_PLATFORM_PROPERTY, CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationTotalMinorOfCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> squareRootOfPopulationStandardDeviationTotalMinorOfCustomerOrdersAs(String name){
        return squareRootOfPopulationStandardDeviationTotalMinorOfCustomerOrdersAs(name, Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> squareRootOfPopulationStandardDeviationTotalMinorOfCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
        addRelationScalarAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("stddev_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "squareRootOfPopulationStandardDeviationTotalMinorOfCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> sampleVarianceTotalMinorOfCustomerOrders(){
        addRelationScalarAggregate("varSampTotalMinorOfCustomerOrders", Q.customerOrders().unlimited(),
            CustomerOrder.COMMERCE_PLATFORM_PROPERTY, CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceTotalMinorOfCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> sampleVarianceTotalMinorOfCustomerOrdersAs(String name){
        return sampleVarianceTotalMinorOfCustomerOrdersAs(name, Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> sampleVarianceTotalMinorOfCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
        addRelationScalarAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_samp".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "sampleVarianceTotalMinorOfCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }
    public CommercePlatformRequest<T> samplePopulationVarianceTotalMinorOfCustomerOrders(){
        addRelationScalarAggregate("varPopTotalMinorOfCustomerOrders", Q.customerOrders().unlimited(),
            CustomerOrder.COMMERCE_PLATFORM_PROPERTY, CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceTotalMinorOfCustomerOrders", null, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }

    public CommercePlatformRequest<T> samplePopulationVarianceTotalMinorOfCustomerOrdersAs(String name){
        return samplePopulationVarianceTotalMinorOfCustomerOrdersAs(name, Q.customerOrders().unlimited());
    }

    public CommercePlatformRequest<T> samplePopulationVarianceTotalMinorOfCustomerOrdersAs(String name, CustomerOrderRequest subRequest){
        addRelationScalarAggregate(name, subRequest, CustomerOrder.COMMERCE_PLATFORM_PROPERTY,
            CustomerOrder.TOTAL_MINOR_PROPERTY,
            io.teaql.core.AggrFunction.valueOf("var_pop".toUpperCase(java.util.Locale.ROOT)),
            io.teaql.core.QueryOperation.nativeMethod(io.teaql.core.QueryOperation.Kind.AGGREGATE, "samplePopulationVarianceTotalMinorOfCustomerOrdersAs", name, CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY));
        return this;
    }



    /**
     * get topN records
     * @param topN  records number
     */
    public CommercePlatformRequest<T> top(int topN) {
        super.top(topN);
        return this;
    }

    /** Cross-runtime bounded-query alias. */
    public CommercePlatformRequest<T> limit(int limit) {
        return top(limit);
    }

    /**
     * get records from offset(inclusive) to offset+size(exclusive)
     * @param offset record offset
     * @param size records number
     */
    public CommercePlatformRequest<T> offset(int offset, int size) {
        super.offset(offset, size);
        return this;
    }

    /**
     * retrieve all records
     */
    public CommercePlatformRequest<T> unlimited() {
        super.unlimited();
        return this;
    }

    /**
     * get records of one page
     * @param pageNumber page number(1-based)
     * @param pageSize page size
     */
    public CommercePlatformRequest<T> page(int pageNumber, int pageSize) {
        int offset = (pageNumber - 1) * pageSize;
        return offset(offset, pageSize);
   }

    /**
     * get records of one page, default page size is 10
     * @param pageNumber page number(1-based)
     */
    public CommercePlatformRequest<T> page(int pageNumber) {
        return page(pageNumber, 10);
   }
}