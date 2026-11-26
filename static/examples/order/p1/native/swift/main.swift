import Foundation
import TeaQLCore
import TeaQLSQLite
import GeneratedTeaQL

enum OrderError: Error { case invalidQuantity, invalidState(String) }
let seedReason = "Seed the Order workflow fixture"
let editReason = "Edit draft Order quantity and totals atomically"
func required<T>(_ value: T?) throws -> T { guard let value else { throw OrderError.invalidState("Required loaded value") }; return value }
func require(_ value: Bool, _ message: String) throws { if !value { throw OrderError.invalidState(message) } }
func report(_ name: String, _ value: Any) throws {
    let data = try JSONSerialization.data(withJSONObject: ["case": name, "value": value], options: [.sortedKeys])
    print("ORDER_CASE " + String(decoding: data, as: UTF8.self))
}
func nullable(_ value: String?) -> Any { if let value { return value }; return NSNull() }
func missing<T>(_ call: () throws -> T) throws -> [String: String] {
    do { _ = try call() } catch { return ["type": String(reflecting: type(of: error)), "message": String(describing: error)] }
    throw OrderError.invalidState("NotLoaded unexpectedly succeeded")
}
struct Fixture: Decodable {
    let orders: [Order]
    struct Order: Decodable {
        let orderNumber: String, buyerReference: String, currencyCode: String, totalMinor: Int64, orderNote: String?
        let items: [Item]
    }
    struct Item: Decodable { let skuCode: String, productName: String, quantity: Int64, unitPriceMinor: Int64, lineTotalMinor: Int64 }
}
func graph(_ context: UserContext) async throws -> [[String: Any]] {
    let rows = try await Q.customerOrders().orderByOrderNumberAscending().orderByIdAscending()
        .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(101)).limit(10)
        .comment("Read bounded full Order graphs").purpose("Verify persisted Order workflow results").executeForList(context)
    return try rows.map { order in
        let children: [[String: Any]] = try order.orderItemList.map { item in
            ["sku": try required(E.orderItem(item).skuCode().eval()), "productName": try required(E.orderItem(item).productName().eval()),
             "quantity": try required(E.orderItem(item).quantity().eval()), "unitPriceMinor": try required(E.orderItem(item).unitPriceMinor().eval()),
             "lineTotalMinor": try required(E.orderItem(item).lineTotalMinor().eval()), "version": try required(E.orderItem(item).version().eval())]
        }
        return ["orderNumber": try required(E.customerOrder(order).orderNumber().eval()), "totalMinor": try required(E.customerOrder(order).totalMinor().eval()),
                "note": nullable(try E.customerOrder(order).orderNote().eval()), "version": try required(E.customerOrder(order).version().eval()), "items": children]
    }
}
func edit(_ context: UserContext, _ quantity: Double, _ rollback: Bool) async throws {
    guard quantity.isFinite && quantity.rounded(.towardZero) == quantity && (1...100).contains(quantity) else { throw OrderError.invalidQuantity }
    let rows = try await Q.customerOrders().withOrderNumberIs("ORD-2026-1001")
        .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(101)).limit(2)
        .comment("Load full draft and bounded full items").purpose("Validate and edit one draft order").executeForList(context)
    try require(rows.count == 1, "Expected one order"); var order = rows[0]
    try require(E.customerOrder(order).orderStatusId().eval() == 1001, "Only DRAFT orders can be edited")
    try require(E.customerOrder(order).currencyCode().eval() == "USD", "Unsupported currency")
    try require(order.orderItemList.count <= 100, "Order item limit exceeded")
    var selected: Int? = nil; var total: Int64 = 0
    for index in order.orderItemList.indices {
        let item = order.orderItemList[index]
        let price = try required(E.orderItem(item).unitPriceMinor().eval()); var units = try required(E.orderItem(item).quantity().eval())
        try require((0...100000).contains(price) && (1...100).contains(units), "Invalid persisted price or quantity")
        try require(E.orderItem(item).lineTotalMinor().eval() == price * units, "Invalid persisted line total")
        if try E.orderItem(item).skuCode().eval() == "SKU-NOTEBOOK" {
            try require(selected == nil, "Duplicate SKU"); selected = index; units = Int64(quantity)
        }
        let line = price.multipliedReportingOverflow(by: units); let sum = total.addingReportingOverflow(line.partialValue)
        try require(!line.overflow && !sum.overflow, "Money overflow"); total = sum.partialValue
    }
    let index = try required(selected); try require(total <= 1000000000, "Invalid total")
    if rollback {
        var winner = try required(try await Q.orderItems().withIdIs(required(E.orderItem(order.orderItemList[index]).id().eval())).limit(2)
            .comment("Load independent item revision").purpose("Probe atomic rollback on stale child").executeForList(context).first)
        winner.updateProductName("Notebook (concurrent winner)")
        _ = try await winner.auditAs("Advance Order item before stale graph probe").save(context)
    }
    let price = try required(E.orderItem(order.orderItemList[index]).unitPriceMinor().eval())
    order.orderItemList[index].updateQuantity(Int64(quantity)); order.orderItemList[index].updateLineTotalMinor(Int64(quantity) * price)
    order.updateTotalMinor(total); print("ORDER_GRAPH_ATTEMPT")
    _ = try await order.auditAs(editReason).save(context)
}
func worker(_ context: UserContext) async throws {
    let env=ProcessInfo.processInfo.environment
    let name=try required(env["ORDER_WORKER"]), target=try required(env["ORDER_TARGET"]), note=try required(env["ORDER_NOTE"])
    let rows=try await Q.customerOrders().withOrderNumberIs(target).limit(2)
        .comment("Load complete Order before write barrier").purpose("Retain original version for concurrent note update").executeForList(context)
    try require(rows.count == 1,"Expected one worker order"); var order=rows[0]
    var result: [String:Any] = try ["worker":name,"target":target,"note":note,"pid":ProcessInfo.processInfo.processIdentifier,
        "observedVersion":required(E.customerOrder(order).version().eval()),"observedNote":nullable(E.customerOrder(order).orderNote().eval())]
    let barrier=URL(fileURLWithPath:try required(env["ORDER_BARRIER"]))
    try JSONSerialization.data(withJSONObject:result).write(to:barrier.appendingPathComponent(name+".ready"),options:.atomic)
    let release=barrier.appendingPathComponent(try required(env["ORDER_RELEASE"])).path
    let deadline=Date().addingTimeInterval(45)
    while !FileManager.default.fileExists(atPath:release) {
        try require(Date()<deadline,"Worker barrier timeout");try await Task.sleep(nanoseconds:10_000_000)
    }
    order.updateOrderNote(note);var outcome="committed",reason=""
    do { _ = try await order.auditAs("Revise Order note with optimistic version").save(context) }
    catch { outcome="conflict";reason=String(describing:error) }
    result["outcome"]=outcome;result["conflictReason"]=reason
    print("ORDER_WORKER "+String(decoding:try JSONSerialization.data(withJSONObject:result,options:[.sortedKeys]),as:UTF8.self))
}

let phase = try required(CommandLine.arguments.dropFirst().first)
let provider = try SQLiteDataService(path: required(ProcessInfo.processInfo.environment["ORDER_DATABASE"]))
var runtime = TeaQLRuntime(); try runtime.install(GeneratedRuntimeModule.module)
let context = UserContext(runtime: runtime, actor: "order-example", trustedTenant: "order-example",
    queryExecutor: provider, mutationExecutor: provider, requestPolicy: RequestPolicy { $0 })
if phase != "worker" { try await context.ensureSchema(GeneratedRuntimeModule.module) }
switch phase {
case "worker": try await worker(context)
case "bootstrap": break
case "seed":
    let decoder = JSONDecoder(); decoder.keyDecodingStrategy = .convertFromSnakeCase
    let fixture = try decoder.decode(Fixture.self, from: Data(contentsOf: URL(fileURLWithPath: required(ProcessInfo.processInfo.environment["ORDER_FIXTURE"]))))
    for input in fixture.orders {
        var order = try Q.customerOrders().comment("Create fixture order").purpose("Seed Order workflow").newEntity(context)
        order.updateCommercePlatform(1); order.updateOrderStatusToDraft(); order.updateOrderNumber(input.orderNumber); order.updateBuyerReference(input.buyerReference)
        order.updateCurrencyCode(input.currencyCode); order.updateTotalMinor(input.totalMinor); order.updateOrderNote(input.orderNote)
        _ = try await order.auditAs(seedReason).save(context)
        let savedRows = try await Q.customerOrders().withOrderNumberIs(input.orderNumber).limit(2)
            .comment("Reload persisted order identity").purpose("Attach items to the authoritative saved order").executeForList(context)
        try require(savedRows.count == 1, "Expected one saved order")
        let id = try required(E.customerOrder(savedRows[0]).id().eval())
        for line in input.items {
            var item = try Q.orderItems().comment("Create fixture item").purpose("Seed Order workflow").newEntity(context)
            item.updateCustomerOrder(id); item.updateSkuCode(line.skuCode); item.updateProductName(line.productName); item.updateQuantity(line.quantity)
            item.updateUnitPriceMinor(line.unitPriceMinor); item.updateLineTotalMinor(line.lineTotalMinor); _ = try await item.auditAs(seedReason).save(context)
        }
    }
// scenario: draft-graph, restart-readback
case "p1-read", "draft-graph", "restart-readback": try report(phase, await graph(context))
// scenario: note-value, note-null, note-empty
case "note-value", "note-null", "note-empty":
    let number = phase == "note-null" ? "ORD-2026-1002" : phase == "note-empty" ? "ORD-2026-1003" : "ORD-2026-1001"
    let order = try required(try await Q.customerOrdersWithMinimalFields().selectOrderNote().withOrderNumberIs(number).limit(2)
        .comment("Select nullable order note").purpose("Verify loaded note and null-only default").executeForList(context).first)
    try report(phase, ["value": nullable(E.customerOrder(order).orderNote().eval()), "fallback": E.customerOrder(order).orderNote().orElse("No note")])
// scenario: note-not-loaded
case "note-not-loaded":
    let order = try required(try await Q.customerOrdersWithMinimalFields().selectOrderNumber().withOrderNumberIs("ORD-2026-1001").limit(2)
        .comment("Omit order note from projection").purpose("Expose missing-field errors").executeForList(context).first)
    try report(phase, ["eval": missing { try E.customerOrder(order).orderNote().eval() }, "fallback": missing { try E.customerOrder(order).orderNote().orElse("No note") }])
// scenario: invalid-quantity
case "invalid-quantity":
    var results: [[String: Any]] = []
    for quantity in [0.0, -1.0, 1.5, 101.0] {
        do { try await edit(context, quantity, false); throw OrderError.invalidState("Invalid quantity accepted") }
        catch OrderError.invalidQuantity { results.append(["quantity": quantity, "rejected": true, "reason": "Quantity must be an integer in [1, 100]"]) }
    }; try report(phase, results)
// scenario: draft-edit
case "draft-edit": try await edit(context, 3, false); try report(phase, await graph(context))
case "rollback-probe":
    var conflict: Error? = nil
    do { try await edit(context, 3, true) } catch { conflict = error }
    try report(phase, ["rejected": true, "reason": String(describing: required(conflict))])
default: throw OrderError.invalidState("Unknown phase")
}
print("ORDER_OK phase=" + phase)
