package com.example.orderworkflowservice;

/** Passive generated manifest. Database changes require context.ensureSchema(). */
public final class GeneratedRuntimeModule {
  private static final io.teaql.core.RuntimeModule MODULE = io.teaql.core.RuntimeModule.of(new EntityMetaRegistry())
      .withCheckers(new com.example.orderworkflowservice.commerceplatform.CommercePlatformChecker(), new com.example.orderworkflowservice.orderstatus.OrderStatusChecker(), new com.example.orderworkflowservice.customerorder.CustomerOrderChecker(), new com.example.orderworkflowservice.orderitem.OrderItemChecker())
      .withBootstrap(GeneratedRuntimeModule::ensureGeneratedBootstrap);

  private GeneratedRuntimeModule() {}
  public static io.teaql.core.RuntimeModule module() { return MODULE; }

  /** Canonical KSML field to selected JSON wire name, consumed by HTTP/TFP adapters. */
  public static java.util.Map<String, java.util.Map<String, String>> wireFieldMappings() {
    return java.util.Map.ofEntries(
        java.util.Map.entry("CommercePlatform", java.util.Map.ofEntries(java.util.Map.entry("id", "id"), java.util.Map.entry("name", "name"), java.util.Map.entry("create_time", "createTime"), java.util.Map.entry("update_time", "updateTime"), java.util.Map.entry("version", "version"))),
        java.util.Map.entry("OrderStatus", java.util.Map.ofEntries(java.util.Map.entry("commerce_platform", "commercePlatform"), java.util.Map.entry("id", "id"), java.util.Map.entry("name", "name"), java.util.Map.entry("code", "code"), java.util.Map.entry("display_order", "displayOrder"), java.util.Map.entry("version", "version"))),
        java.util.Map.entry("CustomerOrder", java.util.Map.ofEntries(java.util.Map.entry("id", "id"), java.util.Map.entry("commerce_platform", "commercePlatform"), java.util.Map.entry("order_status", "orderStatus"), java.util.Map.entry("order_number", "orderNumber"), java.util.Map.entry("buyer_reference", "buyerReference"), java.util.Map.entry("currency_code", "currencyCode"), java.util.Map.entry("total_minor", "totalMinor"), java.util.Map.entry("order_note", "orderNote"), java.util.Map.entry("create_time", "createTime"), java.util.Map.entry("update_time", "updateTime"), java.util.Map.entry("version", "version"))),
        java.util.Map.entry("OrderItem", java.util.Map.ofEntries(java.util.Map.entry("id", "id"), java.util.Map.entry("customer_order", "customerOrder"), java.util.Map.entry("sku_code", "skuCode"), java.util.Map.entry("product_name", "productName"), java.util.Map.entry("quantity", "quantity"), java.util.Map.entry("unit_price_minor", "unitPriceMinor"), java.util.Map.entry("line_total_minor", "lineTotalMinor"), java.util.Map.entry("create_time", "createTime"), java.util.Map.entry("update_time", "updateTime"), java.util.Map.entry("version", "version")))
    );
  }

  /** Accepted legacy aliases; empty until explicitly declared by the model. */
  public static java.util.Map<String, java.util.Map<String, String>> wireFieldAliases() {
    return java.util.Map.of();
  }

  private static void ensureGeneratedBootstrap(io.teaql.core.UserContext context) {
    var domainRoots = Q.commercePlatforms().withIdIs(1L).comment("what: locate generated Domain Root").purpose("why: idempotent runtime bootstrap").executeForList(context);
    com.example.orderworkflowservice.commerceplatform.CommercePlatform domainRoot;
    if (domainRoots.isEmpty()) {
      domainRoot = new com.example.orderworkflowservice.commerceplatform.CommercePlatform();
      io.teaql.core.GeneratedSchemaBootstrap.initializeFixedId(context, domainRoot, 1L);
      domainRoot.updateName("Example Order Platform");
      domainRoot.auditAs("create generated Domain Root CommercePlatform").save(context);
    } else { domainRoot = domainRoots.get(0); }
    context.withActiveRoot(new io.teaql.core.ContextEntityRef("CommercePlatform", domainRoot.getId()));
    var constantOrderStatus1001Rows = Q.orderStatuses().withIdIs(1001L).comment("what: locate generated constant").purpose("why: idempotent runtime bootstrap").executeForList(context);
    if (constantOrderStatus1001Rows.isEmpty()) {
      com.example.orderworkflowservice.orderstatus.OrderStatus constantOrderStatus1001 = new com.example.orderworkflowservice.orderstatus.OrderStatus();
      constantOrderStatus1001 = io.teaql.core.GeneratedSchemaBootstrap.initializeFixedId(context, constantOrderStatus1001, 1001L);
      constantOrderStatus1001.updateCommercePlatform(domainRoot);
      constantOrderStatus1001.updateName("Draft");
      constantOrderStatus1001.updateCode("DRAFT");
      constantOrderStatus1001.updateDisplayOrder(new java.math.BigDecimal("1"));
      constantOrderStatus1001.auditAs("create model constant OrderStatus(1001)").save(context);
    } else {
      com.example.orderworkflowservice.orderstatus.OrderStatus constantOrderStatus1001 = constantOrderStatus1001Rows.get(0);
      boolean changed = false;
      if (!(java.util.Objects.equals(constantOrderStatus1001.getCommercePlatform().getId(), domainRoot.getId()))) { constantOrderStatus1001.updateCommercePlatform(domainRoot); changed = true; }
      if (!(java.util.Objects.equals(constantOrderStatus1001.getName(), "Draft"))) { constantOrderStatus1001.updateName("Draft"); changed = true; }
      if (!(java.util.Objects.equals(constantOrderStatus1001.getCode(), "DRAFT"))) { constantOrderStatus1001.updateCode("DRAFT"); changed = true; }
      if (!((constantOrderStatus1001.getDisplayOrder() != null && constantOrderStatus1001.getDisplayOrder().compareTo(new java.math.BigDecimal("1")) == 0))) { constantOrderStatus1001.updateDisplayOrder(new java.math.BigDecimal("1")); changed = true; }
      if (changed) constantOrderStatus1001.auditAs("reconcile model constant OrderStatus(1001)").save(context);
    }
    var constantOrderStatus1002Rows = Q.orderStatuses().withIdIs(1002L).comment("what: locate generated constant").purpose("why: idempotent runtime bootstrap").executeForList(context);
    if (constantOrderStatus1002Rows.isEmpty()) {
      com.example.orderworkflowservice.orderstatus.OrderStatus constantOrderStatus1002 = new com.example.orderworkflowservice.orderstatus.OrderStatus();
      constantOrderStatus1002 = io.teaql.core.GeneratedSchemaBootstrap.initializeFixedId(context, constantOrderStatus1002, 1002L);
      constantOrderStatus1002.updateCommercePlatform(domainRoot);
      constantOrderStatus1002.updateName("Confirmed");
      constantOrderStatus1002.updateCode("CONFIRMED");
      constantOrderStatus1002.updateDisplayOrder(new java.math.BigDecimal("2"));
      constantOrderStatus1002.auditAs("create model constant OrderStatus(1002)").save(context);
    } else {
      com.example.orderworkflowservice.orderstatus.OrderStatus constantOrderStatus1002 = constantOrderStatus1002Rows.get(0);
      boolean changed = false;
      if (!(java.util.Objects.equals(constantOrderStatus1002.getCommercePlatform().getId(), domainRoot.getId()))) { constantOrderStatus1002.updateCommercePlatform(domainRoot); changed = true; }
      if (!(java.util.Objects.equals(constantOrderStatus1002.getName(), "Confirmed"))) { constantOrderStatus1002.updateName("Confirmed"); changed = true; }
      if (!(java.util.Objects.equals(constantOrderStatus1002.getCode(), "CONFIRMED"))) { constantOrderStatus1002.updateCode("CONFIRMED"); changed = true; }
      if (!((constantOrderStatus1002.getDisplayOrder() != null && constantOrderStatus1002.getDisplayOrder().compareTo(new java.math.BigDecimal("2")) == 0))) { constantOrderStatus1002.updateDisplayOrder(new java.math.BigDecimal("2")); changed = true; }
      if (changed) constantOrderStatus1002.auditAs("reconcile model constant OrderStatus(1002)").save(context);
    }
    var constantOrderStatus1003Rows = Q.orderStatuses().withIdIs(1003L).comment("what: locate generated constant").purpose("why: idempotent runtime bootstrap").executeForList(context);
    if (constantOrderStatus1003Rows.isEmpty()) {
      com.example.orderworkflowservice.orderstatus.OrderStatus constantOrderStatus1003 = new com.example.orderworkflowservice.orderstatus.OrderStatus();
      constantOrderStatus1003 = io.teaql.core.GeneratedSchemaBootstrap.initializeFixedId(context, constantOrderStatus1003, 1003L);
      constantOrderStatus1003.updateCommercePlatform(domainRoot);
      constantOrderStatus1003.updateName("Cancelled");
      constantOrderStatus1003.updateCode("CANCELLED");
      constantOrderStatus1003.updateDisplayOrder(new java.math.BigDecimal("3"));
      constantOrderStatus1003.auditAs("create model constant OrderStatus(1003)").save(context);
    } else {
      com.example.orderworkflowservice.orderstatus.OrderStatus constantOrderStatus1003 = constantOrderStatus1003Rows.get(0);
      boolean changed = false;
      if (!(java.util.Objects.equals(constantOrderStatus1003.getCommercePlatform().getId(), domainRoot.getId()))) { constantOrderStatus1003.updateCommercePlatform(domainRoot); changed = true; }
      if (!(java.util.Objects.equals(constantOrderStatus1003.getName(), "Cancelled"))) { constantOrderStatus1003.updateName("Cancelled"); changed = true; }
      if (!(java.util.Objects.equals(constantOrderStatus1003.getCode(), "CANCELLED"))) { constantOrderStatus1003.updateCode("CANCELLED"); changed = true; }
      if (!((constantOrderStatus1003.getDisplayOrder() != null && constantOrderStatus1003.getDisplayOrder().compareTo(new java.math.BigDecimal("3")) == 0))) { constantOrderStatus1003.updateDisplayOrder(new java.math.BigDecimal("3")); changed = true; }
      if (changed) constantOrderStatus1003.auditAs("reconcile model constant OrderStatus(1003)").save(context);
    }
  }
}
