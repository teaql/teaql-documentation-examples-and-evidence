
package com.example.orderworkflowservice;

import io.teaql.core.FieldLayout;
import io.teaql.core.meta.EntityDescriptor;
import io.teaql.core.meta.EntityMetaAssembler;
import io.teaql.core.meta.EntityMetaFactory;
import io.teaql.core.meta.PropertyDescriptor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class EntityMetaRegistry implements EntityMetaAssembler {
  private EntityMetaFactory $factory;

  @Override
  public void assemble(EntityMetaFactory factory) {
    this.$factory = factory;
    registerCommercePlatform();
    registerOrderStatus();
    registerCustomerOrder();
    registerOrderItem();
  }
  private void registerCommercePlatform() {
      FieldLayout.installGenerated(com.example.orderworkflowservice.commerceplatform.CommercePlatform.__TEAQL_FIELD_LAYOUT);
      EntityDescriptor entityDescriptor = new EntityDescriptor();
      entityDescriptor.setType(com.example.orderworkflowservice.commerceplatform.CommercePlatform.INTERNAL_TYPE);
      entityDescriptor.setTargetType(com.example.orderworkflowservice.commerceplatform.CommercePlatform.class);
      entityDescriptor.setEntitySupplier(com.example.orderworkflowservice.commerceplatform.CommercePlatform::new);
      entityDescriptor.with("name", "Commerce Platform")
      .with("module", "Order Management")
      .with("module_key", "order-management");

      entityDescriptor.setAuditMaskFields(java.util.List.of());
      PropertyDescriptor id = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.ID_PROPERTY, Long.class)
      ;
      PropertyDescriptor name = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.NAME_PROPERTY, String.class)
      ;
      PropertyDescriptor createTime = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.CREATE_TIME_PROPERTY, LocalDateTime.class)
      ;
      PropertyDescriptor updateTime = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.UPDATE_TIME_PROPERTY, LocalDateTime.class)
      ;
      PropertyDescriptor version = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.VERSION_PROPERTY, Long.class)
      ;
      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.ID_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.ID_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(11)")
      .with("javaType", "java.lang.Long")
      .with("sqlType", "BIGINT")
      .with("isId", "true")
      .with("isBaseEntityField", "true")
      .with("isBool", "false")
      .with("isNumber", "false")
      .with("isString", "false")
      .with("isDate", "false")
      .with("snowflake_sqlType", "number")
      .with("graphqlType", "Long")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.NAME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.NAME_PROPERTY).with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("javaType", "java.lang.String")
      .with("candidates", "Example Order Platform")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.CREATE_TIME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.CREATE_TIME_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("javaType", "java.time.LocalDateTime")
      .with("candidates", "createTime()")
      .with("sqlType", "TIMESTAMP")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("mssql_sqlType", "dateTime")
      .with("isDateTime", "true")
      .with("createFunction", "now")
      .with("isDate", "true")
      .with("isString", "false")
      .with("graphqlType", "LocalTime")
      .with("isTime", "true")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.UPDATE_TIME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.UPDATE_TIME_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("updateFunction", "now")
      .with("javaType", "java.time.LocalDateTime")
      .with("candidates", "updateTime()")
      .with("sqlType", "TIMESTAMP")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("mssql_sqlType", "dateTime")
      .with("isDateTime", "true")
      .with("createFunction", "now")
      .with("isDate", "true")
      .with("isString", "false")
      .with("graphqlType", "LocalTime")
      .with("isTime", "true")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.VERSION_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.commerceplatform.CommercePlatform.VERSION_PROPERTY).with("isPassword", "false")
      .with("isVersion", "true")
      .with("oracle_sqlType", "number(11)")
      .with("javaType", "java.lang.Long")
      .with("sqlType", "BIGINT")
      .with("isId", "false")
      .with("isBaseEntityField", "true")
      .with("isBool", "false")
      .with("isNumber", "false")
      .with("isString", "false")
      .with("isDate", "false")
      .with("snowflake_sqlType", "number")
      .with("graphqlType", "Long")
      .with("isTime", "false")
      .with("isText", "false");

      $factory.register(entityDescriptor);
  }
  private void registerOrderStatus() {
      FieldLayout.installGenerated(com.example.orderworkflowservice.orderstatus.OrderStatus.__TEAQL_FIELD_LAYOUT);
      EntityDescriptor entityDescriptor = new EntityDescriptor();
      entityDescriptor.setType(com.example.orderworkflowservice.orderstatus.OrderStatus.INTERNAL_TYPE);
      entityDescriptor.setTargetType(com.example.orderworkflowservice.orderstatus.OrderStatus.class);
      entityDescriptor.setEntitySupplier(com.example.orderworkflowservice.orderstatus.OrderStatus::new);
      entityDescriptor.with("name", "Order Status")
      .with("module", "Order Management")
      .with("module_key", "order-management")
      .with("constant", "true")
      .with("identifier", "code");

      entityDescriptor.setAuditMaskFields(java.util.List.of());
      PropertyDescriptor commercePlatform = 
      entityDescriptor.addObjectProperty($factory, com.example.orderworkflowservice.orderstatus.OrderStatus.COMMERCE_PLATFORM_PROPERTY, com.example.orderworkflowservice.commerceplatform.CommercePlatform.INTERNAL_TYPE, com.example.orderworkflowservice.commerceplatform.CommercePlatform.ORDER_STATUS_LIST_PROPERTY, com.example.orderworkflowservice.commerceplatform.CommercePlatform.class)
      ;
      PropertyDescriptor id = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.ID_PROPERTY, Long.class)
      ;
      PropertyDescriptor name = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.NAME_PROPERTY, String.class)
      ;
      PropertyDescriptor code = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.CODE_PROPERTY, String.class)
      ;
      PropertyDescriptor displayOrder = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.DISPLAY_ORDER_PROPERTY, BigDecimal.class)
      ;
      PropertyDescriptor version = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.VERSION_PROPERTY, Long.class)
      ;
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.COMMERCE_PLATFORM_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.COMMERCE_PLATFORM_PROPERTY).with("candidates", "commerce_platform()");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.ID_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.ID_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(11)")
      .with("javaType", "java.lang.Long")
      .with("candidates", "1001,1002,1003")
      .with("sqlType", "BIGINT")
      .with("isId", "true")
      .with("isBaseEntityField", "true")
      .with("isBool", "false")
      .with("isNumber", "false")
      .with("isString", "false")
      .with("isDate", "false")
      .with("snowflake_sqlType", "number")
      .with("graphqlType", "Long")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.NAME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.NAME_PROPERTY).with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("javaType", "java.lang.String")
      .with("candidates", "Draft,Confirmed,Cancelled")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.CODE_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.CODE_PROPERTY).with("identifier", "true")
      .with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("javaType", "java.lang.String")
      .with("candidates", "DRAFT,CONFIRMED,CANCELLED")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.DISPLAY_ORDER_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.DISPLAY_ORDER_PROPERTY).with("isPassword", "false")
      .with("db2_sqlType", "decimal(19,7)")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(19,7)")
      .with("javaType", "java.math.BigDecimal")
      .with("candidates", "1,2,3")
      .with("sqlType", "NUMERIC(19,7)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "true")
      .with("isString", "false")
      .with("isDate", "false")
      .with("graphqlType", "BigDecimal")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.VERSION_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderstatus.OrderStatus.VERSION_PROPERTY).with("isPassword", "false")
      .with("isVersion", "true")
      .with("oracle_sqlType", "number(11)")
      .with("javaType", "java.lang.Long")
      .with("sqlType", "BIGINT")
      .with("isId", "false")
      .with("isBaseEntityField", "true")
      .with("isBool", "false")
      .with("isNumber", "false")
      .with("isString", "false")
      .with("isDate", "false")
      .with("snowflake_sqlType", "number")
      .with("graphqlType", "Long")
      .with("isTime", "false")
      .with("isText", "false");

      $factory.register(entityDescriptor);
  }
  private void registerCustomerOrder() {
      FieldLayout.installGenerated(com.example.orderworkflowservice.customerorder.CustomerOrder.__TEAQL_FIELD_LAYOUT);
      EntityDescriptor entityDescriptor = new EntityDescriptor();
      entityDescriptor.setType(com.example.orderworkflowservice.customerorder.CustomerOrder.INTERNAL_TYPE);
      entityDescriptor.setTargetType(com.example.orderworkflowservice.customerorder.CustomerOrder.class);
      entityDescriptor.setEntitySupplier(com.example.orderworkflowservice.customerorder.CustomerOrder::new);
      entityDescriptor.with("name", "Customer Order")
      .with("module", "Order Management")
      .with("module_key", "order-management");

      entityDescriptor.setAuditMaskFields(java.util.List.of());
      PropertyDescriptor id = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ID_PROPERTY, Long.class)
      ;
      PropertyDescriptor commercePlatform = 
      entityDescriptor.addObjectProperty($factory, com.example.orderworkflowservice.customerorder.CustomerOrder.COMMERCE_PLATFORM_PROPERTY, com.example.orderworkflowservice.commerceplatform.CommercePlatform.INTERNAL_TYPE, com.example.orderworkflowservice.commerceplatform.CommercePlatform.CUSTOMER_ORDER_LIST_PROPERTY, com.example.orderworkflowservice.commerceplatform.CommercePlatform.class)
      ;
      PropertyDescriptor orderStatus = 
      entityDescriptor.addObjectProperty($factory, com.example.orderworkflowservice.customerorder.CustomerOrder.ORDER_STATUS_PROPERTY, com.example.orderworkflowservice.orderstatus.OrderStatus.INTERNAL_TYPE, com.example.orderworkflowservice.orderstatus.OrderStatus.CUSTOMER_ORDER_LIST_PROPERTY, com.example.orderworkflowservice.orderstatus.OrderStatus.class)
      ;
      PropertyDescriptor orderNumber = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ORDER_NUMBER_PROPERTY, String.class)
      ;
      PropertyDescriptor buyerReference = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.BUYER_REFERENCE_PROPERTY, String.class)
      ;
      PropertyDescriptor currencyCode = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.CURRENCY_CODE_PROPERTY, String.class)
      ;
      PropertyDescriptor totalMinor = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.TOTAL_MINOR_PROPERTY, Integer.class)
      ;
      PropertyDescriptor orderNote = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ORDER_NOTE_PROPERTY, String.class)
      ;
      PropertyDescriptor createTime = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.CREATE_TIME_PROPERTY, LocalDateTime.class)
      ;
      PropertyDescriptor updateTime = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.UPDATE_TIME_PROPERTY, LocalDateTime.class)
      ;
      PropertyDescriptor version = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.VERSION_PROPERTY, Long.class)
      ;
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ID_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ID_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(11)")
      .with("javaType", "java.lang.Long")
      .with("sqlType", "BIGINT")
      .with("isId", "true")
      .with("isBaseEntityField", "true")
      .with("isBool", "false")
      .with("isNumber", "false")
      .with("isString", "false")
      .with("isDate", "false")
      .with("snowflake_sqlType", "number")
      .with("graphqlType", "Long")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.COMMERCE_PLATFORM_PROPERTY).with("required", "true");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ORDER_STATUS_PROPERTY).with("required", "true");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ORDER_NUMBER_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ORDER_NUMBER_PROPERTY).with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("javaType", "java.lang.String")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.BUYER_REFERENCE_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.BUYER_REFERENCE_PROPERTY).with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("javaType", "java.lang.String")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.CURRENCY_CODE_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.CURRENCY_CODE_PROPERTY).with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("javaType", "java.lang.String")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.TOTAL_MINOR_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.TOTAL_MINOR_PROPERTY).with("isPassword", "false")
      .with("db2_sqlType", "decimal(19,7)")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(19,7)")
      .with("javaType", "java.lang.Integer")
      .with("sqlType", "INTEGER")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "true")
      .with("isInt", "true")
      .with("isString", "false")
      .with("isDate", "false")
      .with("graphqlType", "Int")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.ORDER_NOTE_PROPERTY).with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("optional", "true")
      .with("javaType", "java.lang.String")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.CREATE_TIME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.CREATE_TIME_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("javaType", "java.time.LocalDateTime")
      .with("sqlType", "TIMESTAMP")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("mssql_sqlType", "dateTime")
      .with("isDateTime", "true")
      .with("createFunction", "now")
      .with("isDate", "true")
      .with("isString", "false")
      .with("graphqlType", "LocalTime")
      .with("isTime", "true")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.UPDATE_TIME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.UPDATE_TIME_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("updateFunction", "now")
      .with("javaType", "java.time.LocalDateTime")
      .with("sqlType", "TIMESTAMP")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("mssql_sqlType", "dateTime")
      .with("isDateTime", "true")
      .with("createFunction", "now")
      .with("isDate", "true")
      .with("isString", "false")
      .with("graphqlType", "LocalTime")
      .with("isTime", "true")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.VERSION_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.customerorder.CustomerOrder.VERSION_PROPERTY).with("isPassword", "false")
      .with("isVersion", "true")
      .with("oracle_sqlType", "number(11)")
      .with("javaType", "java.lang.Long")
      .with("sqlType", "BIGINT")
      .with("isId", "false")
      .with("isBaseEntityField", "true")
      .with("isBool", "false")
      .with("isNumber", "false")
      .with("isString", "false")
      .with("isDate", "false")
      .with("snowflake_sqlType", "number")
      .with("graphqlType", "Long")
      .with("isTime", "false")
      .with("isText", "false");

      $factory.register(entityDescriptor);
  }
  private void registerOrderItem() {
      FieldLayout.installGenerated(com.example.orderworkflowservice.orderitem.OrderItem.__TEAQL_FIELD_LAYOUT);
      EntityDescriptor entityDescriptor = new EntityDescriptor();
      entityDescriptor.setType(com.example.orderworkflowservice.orderitem.OrderItem.INTERNAL_TYPE);
      entityDescriptor.setTargetType(com.example.orderworkflowservice.orderitem.OrderItem.class);
      entityDescriptor.setEntitySupplier(com.example.orderworkflowservice.orderitem.OrderItem::new);
      entityDescriptor.with("name", "Order Item")
      .with("module", "Order Management")
      .with("module_key", "order-management");

      entityDescriptor.setAuditMaskFields(java.util.List.of());
      PropertyDescriptor id = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.ID_PROPERTY, Long.class)
      ;
      PropertyDescriptor customerOrder = 
      entityDescriptor.addObjectProperty($factory, com.example.orderworkflowservice.orderitem.OrderItem.CUSTOMER_ORDER_PROPERTY, com.example.orderworkflowservice.customerorder.CustomerOrder.INTERNAL_TYPE, com.example.orderworkflowservice.customerorder.CustomerOrder.ORDER_ITEM_LIST_PROPERTY, com.example.orderworkflowservice.customerorder.CustomerOrder.class)
      ;
      PropertyDescriptor skuCode = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.SKU_CODE_PROPERTY, String.class)
      ;
      PropertyDescriptor productName = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.PRODUCT_NAME_PROPERTY, String.class)
      ;
      PropertyDescriptor quantity = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.QUANTITY_PROPERTY, Integer.class)
      ;
      PropertyDescriptor unitPriceMinor = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.UNIT_PRICE_MINOR_PROPERTY, Integer.class)
      ;
      PropertyDescriptor lineTotalMinor = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.LINE_TOTAL_MINOR_PROPERTY, Integer.class)
      ;
      PropertyDescriptor createTime = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.CREATE_TIME_PROPERTY, LocalDateTime.class)
      ;
      PropertyDescriptor updateTime = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.UPDATE_TIME_PROPERTY, LocalDateTime.class)
      ;
      PropertyDescriptor version = 
      entityDescriptor.addSimpleProperty(com.example.orderworkflowservice.orderitem.OrderItem.VERSION_PROPERTY, Long.class)
      ;
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.ID_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.ID_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(11)")
      .with("javaType", "java.lang.Long")
      .with("sqlType", "BIGINT")
      .with("isId", "true")
      .with("isBaseEntityField", "true")
      .with("isBool", "false")
      .with("isNumber", "false")
      .with("isString", "false")
      .with("isDate", "false")
      .with("snowflake_sqlType", "number")
      .with("graphqlType", "Long")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.CUSTOMER_ORDER_PROPERTY).with("required", "true");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.SKU_CODE_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.SKU_CODE_PROPERTY).with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("javaType", "java.lang.String")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.PRODUCT_NAME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.PRODUCT_NAME_PROPERTY).with("isPassword", "false")
      .with("max", "100")
      .with("isVersion", "false")
      .with("javaType", "java.lang.String")
      .with("sqlType", "VARCHAR(<max>)")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("isString", "true")
      .with("isDate", "false")
      .with("graphqlType", "String")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.QUANTITY_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.QUANTITY_PROPERTY).with("isPassword", "false")
      .with("db2_sqlType", "decimal(19,7)")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(19,7)")
      .with("javaType", "java.lang.Integer")
      .with("sqlType", "INTEGER")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "true")
      .with("isInt", "true")
      .with("isString", "false")
      .with("isDate", "false")
      .with("graphqlType", "Int")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.UNIT_PRICE_MINOR_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.UNIT_PRICE_MINOR_PROPERTY).with("isPassword", "false")
      .with("db2_sqlType", "decimal(19,7)")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(19,7)")
      .with("javaType", "java.lang.Integer")
      .with("sqlType", "INTEGER")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "true")
      .with("isInt", "true")
      .with("isString", "false")
      .with("isDate", "false")
      .with("graphqlType", "Int")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.LINE_TOTAL_MINOR_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.LINE_TOTAL_MINOR_PROPERTY).with("isPassword", "false")
      .with("db2_sqlType", "decimal(19,7)")
      .with("isVersion", "false")
      .with("oracle_sqlType", "number(19,7)")
      .with("javaType", "java.lang.Integer")
      .with("sqlType", "INTEGER")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "true")
      .with("isInt", "true")
      .with("isString", "false")
      .with("isDate", "false")
      .with("graphqlType", "Int")
      .with("isTime", "false")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.CREATE_TIME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.CREATE_TIME_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("javaType", "java.time.LocalDateTime")
      .with("sqlType", "TIMESTAMP")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("mssql_sqlType", "dateTime")
      .with("isDateTime", "true")
      .with("createFunction", "now")
      .with("isDate", "true")
      .with("isString", "false")
      .with("graphqlType", "LocalTime")
      .with("isTime", "true")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.UPDATE_TIME_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.UPDATE_TIME_PROPERTY).with("isPassword", "false")
      .with("isVersion", "false")
      .with("updateFunction", "now")
      .with("javaType", "java.time.LocalDateTime")
      .with("sqlType", "TIMESTAMP")
      .with("isId", "false")
      .with("isBool", "false")
      .with("isBaseEntityField", "false")
      .with("isNumber", "false")
      .with("mssql_sqlType", "dateTime")
      .with("isDateTime", "true")
      .with("createFunction", "now")
      .with("isDate", "true")
      .with("isString", "false")
      .with("graphqlType", "LocalTime")
      .with("isTime", "true")
      .with("isText", "false");

      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.VERSION_PROPERTY).with("required", "true");
      entityDescriptor.findProperty(com.example.orderworkflowservice.orderitem.OrderItem.VERSION_PROPERTY).with("isPassword", "false")
      .with("isVersion", "true")
      .with("oracle_sqlType", "number(11)")
      .with("javaType", "java.lang.Long")
      .with("sqlType", "BIGINT")
      .with("isId", "false")
      .with("isBaseEntityField", "true")
      .with("isBool", "false")
      .with("isNumber", "false")
      .with("isString", "false")
      .with("isDate", "false")
      .with("snowflake_sqlType", "number")
      .with("graphqlType", "Long")
      .with("isTime", "false")
      .with("isText", "false");

      $factory.register(entityDescriptor);
  }
}