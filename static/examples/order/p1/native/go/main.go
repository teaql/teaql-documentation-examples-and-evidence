package main

import (
	"encoding/json"
	"fmt"
	"github.com/teaql/teaql-golang/runtime"
	"math"
	. "order-workflow-service-core-workspace/lib"
	"order-workflow-service-core-workspace/lib/customer_order"
	"order-workflow-service-core-workspace/lib/order_item"
	"os"
	"path/filepath"
	"time"
)

const seedReason = "Seed the Order workflow fixture"
const editReason = "Edit draft Order quantity and totals atomically"

type object = map[string]any
type fixture struct {
	Orders []struct {
		Number   string  `json:"order_number"`
		Buyer    string  `json:"buyer_reference"`
		Currency string  `json:"currency_code"`
		Total    int64   `json:"total_minor"`
		Note     *string `json:"order_note"`
		Items    []struct {
			SKU      string `json:"sku_code"`
			Name     string `json:"product_name"`
			Quantity int64  `json:"quantity"`
			Price    int64  `json:"unit_price_minor"`
			Total    int64  `json:"line_total_minor"`
		} `json:"items"`
	} `json:"orders"`
}

func required[T any](value T, present bool) T {
	if !present {
		panic("Required loaded value is null")
	}
	return value
}
func nullable[T any](value T, present bool) any {
	if !present {
		return nil
	}
	return value
}
func check(err error) {
	if err != nil {
		panic(err)
	}
}
func report(name string, value any) {
	data, err := json.Marshal(object{"case": name, "value": value})
	check(err)
	fmt.Println("ORDER_CASE " + string(data))
}
func missing(call func()) (result object) {
	defer func() {
		if e := recover(); e != nil {
			result = object{"type": fmt.Sprintf("%T", e), "message": fmt.Sprint(e)}
		}
	}()
	call()
	return object{"type": "UnexpectedSuccess", "message": "NotLoaded did not fail"}
}
func graph(context *runtime.UserContext) []object {
	rows, err := Q.CustomerOrders().OrderByOrderNumberAsc().OrderByIdAsc().
		SelectOrderItemListWith(Q.OrderItems().OrderBySkuCodeAsc().OrderByIdAsc().Limit(101)).Limit(10).
		Comment("Read bounded full Order graphs").Purpose("Verify persisted Order workflow results").ExecuteForList(context)
	check(err)
	result := []object{}
	for _, order := range rows.Data {
		e := customer_order.NewCustomerOrderExpression(order)
		items := []object{}
		for _, item := range order.OrderItemList().Items() {
			x := order_item.NewOrderItemExpression(item)
			items = append(items, object{"sku": required(x.SkuCode().Eval()), "productName": required(x.ProductName().Eval()), "quantity": required(x.Quantity().Eval()), "unitPriceMinor": required(x.UnitPriceMinor().Eval()), "lineTotalMinor": required(x.LineTotalMinor().Eval()), "version": required(x.Version().Eval())})
		}
		result = append(result, object{"orderNumber": required(e.OrderNumber().Eval()), "totalMinor": required(e.TotalMinor().Eval()), "note": nullable(e.OrderNote().Eval()), "version": required(e.Version().Eval()), "items": items})
	}
	return result
}
func edit(context *runtime.UserContext, quantity float64, rollback bool) error {
	if math.IsNaN(quantity) || math.IsInf(quantity, 0) || math.Trunc(quantity) != quantity || quantity < 1 || quantity > 100 {
		return fmt.Errorf("Quantity must be an integer in [1, 100]")
	}
	rows, err := Q.CustomerOrders().WithOrderNumberIs("ORD-2026-1001").WithOrderStatusIsDraft().
		SelectOrderItemListWith(Q.OrderItems().OrderBySkuCodeAsc().OrderByIdAsc().Limit(101)).Limit(2).
		Comment("Load full draft and bounded full items").Purpose("Validate and edit one draft order").ExecuteForList(context)
	if err != nil {
		return err
	}
	if len(rows.Data) != 1 {
		return fmt.Errorf("Expected one draft order")
	}
	order := rows.Data[0]
	if required(customer_order.NewCustomerOrderExpression(order).CurrencyCode().Eval()) != "USD" {
		return fmt.Errorf("Unsupported currency")
	}
	items := order.OrderItemList().Items()
	if len(items) > 100 {
		return fmt.Errorf("Order item limit exceeded")
	}
	var selected *order_item.OrderItem
	var total int64
	for _, item := range items {
		e := order_item.NewOrderItemExpression(item)
		price := required(e.UnitPriceMinor().Eval())
		units := required(e.Quantity().Eval())
		if price < 0 || price > 100000 || units < 1 || units > 100 || required(e.LineTotalMinor().Eval()) != price*units {
			return fmt.Errorf("Invalid persisted item amount")
		}
		if required(e.SkuCode().Eval()) == "SKU-NOTEBOOK" {
			if selected != nil {
				return fmt.Errorf("Duplicate SKU")
			}
			selected = item
			units = int64(quantity)
		}
		total += price * units
	}
	if selected == nil || total > 1000000000 {
		return fmt.Errorf("Missing item or invalid total")
	}
	if rollback {
		winner, err := Q.OrderItems().WithIdIs(required(order_item.NewOrderItemExpression(selected).Id().Eval())).Limit(2).
			Comment("Load independent item revision").Purpose("Probe atomic rollback on stale child").ExecuteForOne(context)
		if err != nil {
			return err
		}
		if winner == nil {
			return fmt.Errorf("Missing winner")
		}
		winner.UpdateProductName("Notebook (concurrent winner)")
		if _, err = winner.AuditAs("Advance Order item before stale graph probe").Save(context); err != nil {
			return err
		}
	}
	selected.UpdateQuantity(int64(quantity))
	selected.UpdateLineTotalMinor(int64(quantity) * required(order_item.NewOrderItemExpression(selected).UnitPriceMinor().Eval()))
	order.UpdateTotalMinor(total)
	fmt.Println("ORDER_GRAPH_ATTEMPT")
	_, err = order.AuditAs(editReason).Save(context)
	return err
}
func worker(context *runtime.UserContext) {
	name, target, note := os.Getenv("ORDER_WORKER"), os.Getenv("ORDER_TARGET"), os.Getenv("ORDER_NOTE")
	rows, err := Q.CustomerOrders().WithOrderNumberIs(target).Limit(2).
		Comment("Load complete Order before write barrier").Purpose("Retain original version for concurrent note update").ExecuteForList(context)
	check(err)
	if len(rows.Data) != 1 {
		panic("Expected one worker order")
	}
	order := rows.Data[0]
	e := customer_order.NewCustomerOrderExpression(order)
	result := object{"worker": name, "target": target, "note": note, "pid": os.Getpid(), "observedVersion": required(e.Version().Eval()), "observedNote": nullable(e.OrderNote().Eval())}
	barrier := os.Getenv("ORDER_BARRIER")
	data, err := json.Marshal(result)
	check(err)
	check(os.WriteFile(filepath.Join(barrier, name+".tmp"), data, 0600))
	check(os.Rename(filepath.Join(barrier, name+".tmp"), filepath.Join(barrier, name+".ready")))
	deadline := time.Now().Add(45 * time.Second)
	for {
		_, err := os.Stat(filepath.Join(barrier, os.Getenv("ORDER_RELEASE")))
		if err == nil {
			break
		}
		if !os.IsNotExist(err) {
			panic(err)
		}
		if time.Now().After(deadline) {
			panic("Worker barrier timeout")
		}
		time.Sleep(10 * time.Millisecond)
	}
	order.UpdateOrderNote(&note)
	_, err = order.AuditAs("Revise Order note with optimistic version").Save(context)
	result["outcome"] = "committed"
	result["conflictReason"] = ""
	if err != nil {
		result["outcome"] = "conflict"
		result["conflictReason"] = err.Error()
	}
	data, err = json.Marshal(result)
	check(err)
	fmt.Println("ORDER_WORKER " + string(data))
}

func main() {
	phase := os.Args[1]
	context, err := ServiceRuntimeFromEnv()
	check(err)
	if phase != "worker" {
		check(EnsureSchema(context))
	}
	switch phase {
	case "worker":
		worker(context)
	case "bootstrap":
	case "seed":
		data, err := os.ReadFile(os.Getenv("ORDER_FIXTURE"))
		check(err)
		var f fixture
		check(json.Unmarshal(data, &f))
		for _, input := range f.Orders {
			order := Q.CustomerOrders().Comment("Create fixture order").Purpose("Seed Order workflow").NewEntity(context)
			order.UpdateCommercePlatformId(1)
			order.UpdateOrderStatusToDraft()
			order.UpdateOrderNumber(input.Number)
			order.UpdateBuyerReference(input.Buyer)
			order.UpdateCurrencyCode(input.Currency)
			order.UpdateTotalMinor(input.Total)
			order.UpdateOrderNote(input.Note)
			saved, err := order.AuditAs(seedReason).Save(context)
			check(err)
			id := required(customer_order.NewCustomerOrderExpression(saved).Id().Eval())
			for _, line := range input.Items {
				item := Q.OrderItems().Comment("Create fixture item").Purpose("Seed Order workflow").NewEntity(context)
				item.UpdateCustomerOrderId(id)
				item.UpdateSkuCode(line.SKU)
				item.UpdateProductName(line.Name)
				item.UpdateQuantity(line.Quantity)
				item.UpdateUnitPriceMinor(line.Price)
				item.UpdateLineTotalMinor(line.Total)
				_, err := item.AuditAs(seedReason).Save(context)
				check(err)
			}
		}
	// scenario: draft-graph, restart-readback
	case "p1-read", "draft-graph", "restart-readback":
		report(phase, graph(context))
	// scenario: note-value, note-null, note-empty
	case "note-value", "note-null", "note-empty":
		number := "ORD-2026-1001"
		if phase == "note-null" {
			number = "ORD-2026-1002"
		}
		if phase == "note-empty" {
			number = "ORD-2026-1003"
		}
		order, err := Q.CustomerOrdersMinimal().SelectOrderNote().WithOrderNumberIs(number).Limit(2).
			Comment("Select nullable order note").Purpose("Verify loaded note and null-only default").ExecuteForOne(context)
		check(err)
		e := customer_order.NewCustomerOrderExpression(order)
		fallback := "No note"
		report(phase, object{"value": nullable(e.OrderNote().Eval()), "fallback": e.OrderNote().OrElse(&fallback)})
	// scenario: note-not-loaded
	case "note-not-loaded":
		order, err := Q.CustomerOrdersMinimal().SelectOrderNumber().WithOrderNumberIs("ORD-2026-1001").Limit(2).
			Comment("Omit order note from projection").Purpose("Expose missing-field errors").ExecuteForOne(context)
		check(err)
		e := customer_order.NewCustomerOrderExpression(order)
		fallback := "No note"
		report(phase, object{"eval": missing(func() { e.OrderNote().Eval() }), "fallback": missing(func() { e.OrderNote().OrElse(&fallback) })})
	// scenario: invalid-quantity
	case "invalid-quantity":
		results := []object{}
		for _, quantity := range []float64{0, -1, 1.5, 101} {
			err := edit(context, quantity, false)
			if err == nil || err.Error() != "Quantity must be an integer in [1, 100]" {
				panic("Wrong validation outcome")
			}
			results = append(results, object{"quantity": quantity, "rejected": true, "reason": err.Error()})
		}
		report(phase, results)
	// scenario: draft-edit
	case "draft-edit":
		check(edit(context, 3, false))
		report(phase, graph(context))
	case "rollback-probe":
		err := edit(context, 3, true)
		if err == nil {
			panic("Stale child accepted")
		}
		report(phase, object{"rejected": true, "reason": err.Error()})
	default:
		panic("Unknown phase")
	}
	fmt.Println("ORDER_OK phase=" + phase)
}
