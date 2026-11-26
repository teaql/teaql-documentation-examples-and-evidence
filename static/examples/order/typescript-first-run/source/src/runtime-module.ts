import { ObjectLocation, RuntimeModule } from "teaql-ts";
import { ENTITY_SCHEMAS } from "./teaql-node-sql";
import { ensureGeneratedBootstrap } from "./generated-bootstrap";

/** Generated canonical KSML to selected-wire mapping. Never infer this from TS members. */
export const GENERATED_WIRE_MODEL_METADATA = Object.freeze({
  profile: "camelCase" as const,
  entities: Object.freeze({
    "CommercePlatform": Object.freeze({
      entityType: "CommercePlatform",
      profile: "camelCase" as const,
      fields: Object.freeze({
        "id": Object.freeze({ canonicalName: "id", wireName: "id", aliases: Object.freeze([] as string[]) }),
        "name": Object.freeze({ canonicalName: "name", wireName: "name", aliases: Object.freeze([] as string[]) }),
        "create_time": Object.freeze({ canonicalName: "create_time", wireName: "createTime", aliases: Object.freeze([] as string[]) }),
        "update_time": Object.freeze({ canonicalName: "update_time", wireName: "updateTime", aliases: Object.freeze([] as string[]) }),
        "version": Object.freeze({ canonicalName: "version", wireName: "version", aliases: Object.freeze([] as string[]) })
      }),
    }),
    "OrderStatus": Object.freeze({
      entityType: "OrderStatus",
      profile: "camelCase" as const,
      fields: Object.freeze({
        "commerce_platform": Object.freeze({ canonicalName: "commerce_platform", wireName: "commercePlatform", aliases: Object.freeze([] as string[]) }),
        "id": Object.freeze({ canonicalName: "id", wireName: "id", aliases: Object.freeze([] as string[]) }),
        "name": Object.freeze({ canonicalName: "name", wireName: "name", aliases: Object.freeze([] as string[]) }),
        "code": Object.freeze({ canonicalName: "code", wireName: "code", aliases: Object.freeze([] as string[]) }),
        "display_order": Object.freeze({ canonicalName: "display_order", wireName: "displayOrder", aliases: Object.freeze([] as string[]) }),
        "version": Object.freeze({ canonicalName: "version", wireName: "version", aliases: Object.freeze([] as string[]) })
      }),
    }),
    "CustomerOrder": Object.freeze({
      entityType: "CustomerOrder",
      profile: "camelCase" as const,
      fields: Object.freeze({
        "id": Object.freeze({ canonicalName: "id", wireName: "id", aliases: Object.freeze([] as string[]) }),
        "commerce_platform": Object.freeze({ canonicalName: "commerce_platform", wireName: "commercePlatform", aliases: Object.freeze([] as string[]) }),
        "order_status": Object.freeze({ canonicalName: "order_status", wireName: "orderStatus", aliases: Object.freeze([] as string[]) }),
        "order_number": Object.freeze({ canonicalName: "order_number", wireName: "orderNumber", aliases: Object.freeze([] as string[]) }),
        "buyer_reference": Object.freeze({ canonicalName: "buyer_reference", wireName: "buyerReference", aliases: Object.freeze([] as string[]) }),
        "currency_code": Object.freeze({ canonicalName: "currency_code", wireName: "currencyCode", aliases: Object.freeze([] as string[]) }),
        "total_minor": Object.freeze({ canonicalName: "total_minor", wireName: "totalMinor", aliases: Object.freeze([] as string[]) }),
        "order_note": Object.freeze({ canonicalName: "order_note", wireName: "orderNote", aliases: Object.freeze([] as string[]) }),
        "create_time": Object.freeze({ canonicalName: "create_time", wireName: "createTime", aliases: Object.freeze([] as string[]) }),
        "update_time": Object.freeze({ canonicalName: "update_time", wireName: "updateTime", aliases: Object.freeze([] as string[]) }),
        "version": Object.freeze({ canonicalName: "version", wireName: "version", aliases: Object.freeze([] as string[]) })
      }),
    }),
    "OrderItem": Object.freeze({
      entityType: "OrderItem",
      profile: "camelCase" as const,
      fields: Object.freeze({
        "id": Object.freeze({ canonicalName: "id", wireName: "id", aliases: Object.freeze([] as string[]) }),
        "customer_order": Object.freeze({ canonicalName: "customer_order", wireName: "customerOrder", aliases: Object.freeze([] as string[]) }),
        "sku_code": Object.freeze({ canonicalName: "sku_code", wireName: "skuCode", aliases: Object.freeze([] as string[]) }),
        "product_name": Object.freeze({ canonicalName: "product_name", wireName: "productName", aliases: Object.freeze([] as string[]) }),
        "quantity": Object.freeze({ canonicalName: "quantity", wireName: "quantity", aliases: Object.freeze([] as string[]) }),
        "unit_price_minor": Object.freeze({ canonicalName: "unit_price_minor", wireName: "unitPriceMinor", aliases: Object.freeze([] as string[]) }),
        "line_total_minor": Object.freeze({ canonicalName: "line_total_minor", wireName: "lineTotalMinor", aliases: Object.freeze([] as string[]) }),
        "create_time": Object.freeze({ canonicalName: "create_time", wireName: "createTime", aliases: Object.freeze([] as string[]) }),
        "update_time": Object.freeze({ canonicalName: "update_time", wireName: "updateTime", aliases: Object.freeze([] as string[]) }),
        "version": Object.freeze({ canonicalName: "version", wireName: "version", aliases: Object.freeze([] as string[]) })
      }),
    })
  }),
});

/** Passive generated metadata manifest. It never modifies the database schema. */
export const GENERATED_RUNTIME_MODULE = new RuntimeModule(ENTITY_SCHEMAS, {
  "CommercePlatform": {
    checkAndFix(context, mutation, results) {
      const now = context.getResource("fixTime");
      if (mutation.action === "Create" && mutation.payload["create_time"] == null) {
        mutation.payload["create_time"] = now;
        context.recordFixEvidence({ entityType: "CommercePlatform", modelPath: "create_time", source: "clock", sourceLabel: "graphClock" });
      }

      if (mutation.action === "Create" && mutation.payload["update_time"] == null) {
        mutation.payload["update_time"] = now;
        context.recordFixEvidence({ entityType: "CommercePlatform", modelPath: "update_time", source: "clock", sourceLabel: "graphClock" });
      }
      if (mutation.action === "Update") {
        mutation.payload["update_time"] = now;
        context.recordFixEvidence({ entityType: "CommercePlatform", modelPath: "update_time", source: "clock", sourceLabel: "graphClock" });
      }


      if ((mutation.action === "Create" && mutation.payload["name"] === undefined) || mutation.payload["name"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("name") });
      if (mutation.payload["name"] != null && [...String(mutation.payload["name"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("name"), inputValue: mutation.payload["name"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["create_time"] === undefined) || mutation.payload["create_time"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("create_time") });

      if ((mutation.action === "Create" && mutation.payload["update_time"] === undefined) || mutation.payload["update_time"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("update_time") });


    },
  },
  "OrderStatus": {
    checkAndFix(context, mutation, results) {
      const now = context.getResource("fixTime");
      if ((mutation.action === "Create" && mutation.payload["commerce_platform"] === undefined) || mutation.payload["commerce_platform"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("commerce_platform") });


      if ((mutation.action === "Create" && mutation.payload["name"] === undefined) || mutation.payload["name"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("name") });
      if (mutation.payload["name"] != null && [...String(mutation.payload["name"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("name"), inputValue: mutation.payload["name"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["code"] === undefined) || mutation.payload["code"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("code") });
      if (mutation.payload["code"] != null && [...String(mutation.payload["code"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("code"), inputValue: mutation.payload["code"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["display_order"] === undefined) || mutation.payload["display_order"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("display_order") });


    },
  },
  "CustomerOrder": {
    checkAndFix(context, mutation, results) {
      const now = context.getResource("fixTime");
      if (mutation.action === "Create" && mutation.payload["create_time"] == null) {
        mutation.payload["create_time"] = now;
        context.recordFixEvidence({ entityType: "CustomerOrder", modelPath: "create_time", source: "clock", sourceLabel: "graphClock" });
      }

      if (mutation.action === "Create" && mutation.payload["update_time"] == null) {
        mutation.payload["update_time"] = now;
        context.recordFixEvidence({ entityType: "CustomerOrder", modelPath: "update_time", source: "clock", sourceLabel: "graphClock" });
      }
      if (mutation.action === "Update") {
        mutation.payload["update_time"] = now;
        context.recordFixEvidence({ entityType: "CustomerOrder", modelPath: "update_time", source: "clock", sourceLabel: "graphClock" });
      }


      if ((mutation.action === "Create" && mutation.payload["commerce_platform"] === undefined) || mutation.payload["commerce_platform"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("commerce_platform") });

      if ((mutation.action === "Create" && mutation.payload["order_status"] === undefined) || mutation.payload["order_status"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("order_status") });

      if ((mutation.action === "Create" && mutation.payload["order_number"] === undefined) || mutation.payload["order_number"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("order_number") });
      if (mutation.payload["order_number"] != null && [...String(mutation.payload["order_number"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("order_number"), inputValue: mutation.payload["order_number"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["buyer_reference"] === undefined) || mutation.payload["buyer_reference"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("buyer_reference") });
      if (mutation.payload["buyer_reference"] != null && [...String(mutation.payload["buyer_reference"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("buyer_reference"), inputValue: mutation.payload["buyer_reference"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["currency_code"] === undefined) || mutation.payload["currency_code"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("currency_code") });
      if (mutation.payload["currency_code"] != null && [...String(mutation.payload["currency_code"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("currency_code"), inputValue: mutation.payload["currency_code"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["total_minor"] === undefined) || mutation.payload["total_minor"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("total_minor") });

      if (mutation.payload["order_note"] != null && [...String(mutation.payload["order_note"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("order_note"), inputValue: mutation.payload["order_note"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["create_time"] === undefined) || mutation.payload["create_time"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("create_time") });

      if ((mutation.action === "Create" && mutation.payload["update_time"] === undefined) || mutation.payload["update_time"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("update_time") });


    },
  },
  "OrderItem": {
    checkAndFix(context, mutation, results) {
      const now = context.getResource("fixTime");
      if (mutation.action === "Create" && mutation.payload["create_time"] == null) {
        mutation.payload["create_time"] = now;
        context.recordFixEvidence({ entityType: "OrderItem", modelPath: "create_time", source: "clock", sourceLabel: "graphClock" });
      }

      if (mutation.action === "Create" && mutation.payload["update_time"] == null) {
        mutation.payload["update_time"] = now;
        context.recordFixEvidence({ entityType: "OrderItem", modelPath: "update_time", source: "clock", sourceLabel: "graphClock" });
      }
      if (mutation.action === "Update") {
        mutation.payload["update_time"] = now;
        context.recordFixEvidence({ entityType: "OrderItem", modelPath: "update_time", source: "clock", sourceLabel: "graphClock" });
      }


      if ((mutation.action === "Create" && mutation.payload["customer_order"] === undefined) || mutation.payload["customer_order"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("customer_order") });

      if ((mutation.action === "Create" && mutation.payload["sku_code"] === undefined) || mutation.payload["sku_code"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("sku_code") });
      if (mutation.payload["sku_code"] != null && [...String(mutation.payload["sku_code"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("sku_code"), inputValue: mutation.payload["sku_code"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["product_name"] === undefined) || mutation.payload["product_name"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("product_name") });
      if (mutation.payload["product_name"] != null && [...String(mutation.payload["product_name"])].length > 100) results.push({ ruleId: "max_length", location: ObjectLocation.property("product_name"), inputValue: mutation.payload["product_name"], systemValue: 100 });

      if ((mutation.action === "Create" && mutation.payload["quantity"] === undefined) || mutation.payload["quantity"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("quantity") });

      if ((mutation.action === "Create" && mutation.payload["unit_price_minor"] === undefined) || mutation.payload["unit_price_minor"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("unit_price_minor") });

      if ((mutation.action === "Create" && mutation.payload["line_total_minor"] === undefined) || mutation.payload["line_total_minor"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("line_total_minor") });

      if ((mutation.action === "Create" && mutation.payload["create_time"] === undefined) || mutation.payload["create_time"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("create_time") });

      if ((mutation.action === "Create" && mutation.payload["update_time"] === undefined) || mutation.payload["update_time"] === null) results.push({ ruleId: "required", location: ObjectLocation.property("update_time") });


    },
  }
}, { ...{
  defaultDomainRoot: { entity: "CommercePlatform", id: "1", values: { "name": "Example Order Platform", "createTime": "createTime()", "updateTime": "updateTime()" } },
  constants: [
    { entity: "OrderStatus", id: "1001", values: { "commercePlatform": "1", "name": "Draft", "code": "DRAFT", "displayOrder": 1 } },
    { entity: "OrderStatus", id: "1002", values: { "commercePlatform": "1", "name": "Confirmed", "code": "CONFIRMED", "displayOrder": 2 } },
    { entity: "OrderStatus", id: "1003", values: { "commercePlatform": "1", "name": "Cancelled", "code": "CANCELLED", "displayOrder": 3 } }
  ]
}, ensure: ensureGeneratedBootstrap });