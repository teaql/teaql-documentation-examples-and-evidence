import assert from 'node:assert/strict';

export const orderCases = ['draft-graph','note-value','note-null','note-not-loaded','note-empty','draft-edit','invalid-quantity','restart-readback'];
export const auditReasons = {seed:'Seed the Order workflow fixture', edit:'Edit draft Order quantity and totals atomically'};

export function expectedGraph(fixture, edited = false) {
  return fixture.orders.map(order => ({
    orderNumber:order.order_number, totalMinor: edited && order.order_number === 'ORD-2026-1001' ? 5100 : order.total_minor,
    note:order.order_note, version:edited && order.order_number === 'ORD-2026-1001' ? 2 : 1,
    items:order.items.map(item => {
      const changed = edited && order.order_number === 'ORD-2026-1001' && item.sku_code === 'SKU-NOTEBOOK';
      return {sku:item.sku_code, productName:item.product_name, quantity:changed ? 3 : item.quantity,
        unitPriceMinor:item.unit_price_minor, lineTotalMinor:changed ? 3750 : item.line_total_minor, version:changed ? 2 : 1};
    }).sort((a,b)=>a.sku.localeCompare(b.sku)),
  })).sort((a,b)=>a.orderNumber.localeCompare(b.orderNumber));
}

export function parseOrderReport(log, scenario) {
  const lines=log.split(/\r?\n/).filter(line=>line.startsWith('ORDER_CASE '));
  assert.equal(lines.length,1,'Expected exactly one isolated scenario report');
  const report=JSON.parse(lines[0].slice('ORDER_CASE '.length));
  assert.equal(report.case,scenario,'Unexpected scenario report');
  assert(Object.hasOwn(report,'value'),'Missing native result');
  return report.value;
}

export function checkOrderReport(log, scenario, fixture, expectations) {
  assert(orderCases.includes(scenario));
  const value=parseOrderReport(log,scenario);
  if (['draft-graph','draft-edit','restart-readback'].includes(scenario)) {
    assert.deepEqual(value,expectedGraph(fixture,scenario!=='draft-graph'));
  } else if (scenario==='note-not-loaded') {
    for (const mode of ['eval','fallback']) {
      const failure=value[mode];
      assert(failure && typeof failure.type==='string' && typeof failure.message==='string',`Missing ${mode} native error`);
      const named=/not.?loaded|not (?:been )?loaded|was not selected/i.test(failure.type+' '+failure.message);
      const rustDiagnostic=failure.type==='panic' && ['Coding Logic Bug','access_path:','break_point:','missing_preload:','suggested_fix:'].every(marker=>failure.message.includes(marker));
      assert(named || rustDiagnostic, 'Failure must identify NotLoaded');
      assert(/order_?note/i.test(failure.message), 'Failure must identify order_note access path');
    }
  } else if (scenario==='invalid-quantity') {
    assert.deepEqual(value.map(r=>r.quantity),expectations.invalidQuantities);
    for (const result of value) {
      assert.equal(result.rejected,true);
      assert.match(result.reason,/quantity.*integer.*1.*100/i);
    }
  } else {
    const index={'note-value':0,'note-null':1,'note-empty':2}[scenario];
    const probe=expectations.noteReads[index];
    assert.deepEqual(value,{value:probe.value,fallback:probe.withNullDefault});
  }
  return value;
}

export function assertOrderSnapshots(before,after,mode) {
  if (mode==='unchanged') { assert.deepEqual(after,before,'Read/validation must not mutate persisted fields'); return; }
  assert(['edit','rollback'].includes(mode));
  assert.deepEqual(after.roots,before.roots);
  assert.deepEqual(after.statuses,before.statuses);
  assert.equal(after.orders.length,before.orders.length);
  assert.equal(after.items.length,before.items.length);
  const target=before.orders.find(o=>o.order_number==='ORD-2026-1001');
  assert(target);
  for (const group of ['orders','items']) {
    for (const original of before[group]) {
      const actual=after[group].find(row=>row.id===original.id);
      assert(actual,'Persisted identity changed');
      const expected={...original};
      const orderChange=group==='orders' && original.id===target.id && mode==='edit';
      const itemChange=group==='items' && original.customer_order===target.id && original.sku_code==='SKU-NOTEBOOK';
      if(orderChange) Object.assign(expected,{total_minor:5100,version:2});
      if(itemChange) Object.assign(expected,mode==='edit' ? {quantity:3,line_total_minor:3750,version:2} : {product_name:'Notebook (concurrent winner)',version:2});
      if(orderChange || itemChange) {
        assert(actual.update_time!==null,'Changed row needs update_time');
        // Providers encode timestamps differently; equality is allowed within clock resolution.
        expected.update_time=actual.update_time;
      }
      assert.deepEqual(actual,expected,`Unexpected ${mode} persistence in ${group}/${original.id}`);
    }
  }
}
