import { UserContext } from './teaql-ts';
import { Q } from './generated/Q';
import { CommercePlatform } from './generated/models/CommercePlatform';
import { OrderStatus } from './generated/models/OrderStatus';

/** @internal Generated typed Mutation bootstrap; never call from application code. */
export async function ensureGeneratedBootstrap(context: UserContext): Promise<void> {
  let domainRoot = (await Q.commercePlatforms().withIdIs('1').comment('what: locate generated Domain Root').purpose('why: idempotent runtime bootstrap').executeForList(context))[0];
  if (!domainRoot) {
    domainRoot = CommercePlatform.teaqlBootstrapNew('1');
    domainRoot.updateName("Example Order Platform");
    await domainRoot.auditAs('create generated Domain Root CommercePlatform').save(context);
  }
  context.withActiveRoot({ entity: 'CommercePlatform', id: domainRoot.id! });
  let constantOrderStatus1001 = (await Q.orderStatuses().withIdIs("1001").comment('what: locate generated constant OrderStatus(1001)').purpose('why: idempotent runtime bootstrap').executeForList(context))[0];
  if (!constantOrderStatus1001) {
    constantOrderStatus1001 = OrderStatus.teaqlBootstrapNew("1001");
    constantOrderStatus1001.updateCommercePlatform(domainRoot);
    constantOrderStatus1001.updateName("Draft");
    constantOrderStatus1001.updateCode("DRAFT");
    constantOrderStatus1001.updateDisplayOrder(1);
    await constantOrderStatus1001.auditAs('create model constant OrderStatus(1001)').save(context);
  } else {
    let changed = false;
    if (String((constantOrderStatus1001.commercePlatform as any)?.id ?? constantOrderStatus1001.commercePlatform) !== String(domainRoot.id)) { constantOrderStatus1001.updateCommercePlatform(domainRoot); changed = true; }
    if (constantOrderStatus1001.name !== "Draft") { constantOrderStatus1001.updateName("Draft"); changed = true; }
    if (constantOrderStatus1001.code !== "DRAFT") { constantOrderStatus1001.updateCode("DRAFT"); changed = true; }
    if (constantOrderStatus1001.displayOrder !== 1) { constantOrderStatus1001.updateDisplayOrder(1); changed = true; }
    if (changed) await constantOrderStatus1001.auditAs('reconcile model constant OrderStatus(1001)').save(context);
  }
  let constantOrderStatus1002 = (await Q.orderStatuses().withIdIs("1002").comment('what: locate generated constant OrderStatus(1002)').purpose('why: idempotent runtime bootstrap').executeForList(context))[0];
  if (!constantOrderStatus1002) {
    constantOrderStatus1002 = OrderStatus.teaqlBootstrapNew("1002");
    constantOrderStatus1002.updateCommercePlatform(domainRoot);
    constantOrderStatus1002.updateName("Confirmed");
    constantOrderStatus1002.updateCode("CONFIRMED");
    constantOrderStatus1002.updateDisplayOrder(2);
    await constantOrderStatus1002.auditAs('create model constant OrderStatus(1002)').save(context);
  } else {
    let changed = false;
    if (String((constantOrderStatus1002.commercePlatform as any)?.id ?? constantOrderStatus1002.commercePlatform) !== String(domainRoot.id)) { constantOrderStatus1002.updateCommercePlatform(domainRoot); changed = true; }
    if (constantOrderStatus1002.name !== "Confirmed") { constantOrderStatus1002.updateName("Confirmed"); changed = true; }
    if (constantOrderStatus1002.code !== "CONFIRMED") { constantOrderStatus1002.updateCode("CONFIRMED"); changed = true; }
    if (constantOrderStatus1002.displayOrder !== 2) { constantOrderStatus1002.updateDisplayOrder(2); changed = true; }
    if (changed) await constantOrderStatus1002.auditAs('reconcile model constant OrderStatus(1002)').save(context);
  }
  let constantOrderStatus1003 = (await Q.orderStatuses().withIdIs("1003").comment('what: locate generated constant OrderStatus(1003)').purpose('why: idempotent runtime bootstrap').executeForList(context))[0];
  if (!constantOrderStatus1003) {
    constantOrderStatus1003 = OrderStatus.teaqlBootstrapNew("1003");
    constantOrderStatus1003.updateCommercePlatform(domainRoot);
    constantOrderStatus1003.updateName("Cancelled");
    constantOrderStatus1003.updateCode("CANCELLED");
    constantOrderStatus1003.updateDisplayOrder(3);
    await constantOrderStatus1003.auditAs('create model constant OrderStatus(1003)').save(context);
  } else {
    let changed = false;
    if (String((constantOrderStatus1003.commercePlatform as any)?.id ?? constantOrderStatus1003.commercePlatform) !== String(domainRoot.id)) { constantOrderStatus1003.updateCommercePlatform(domainRoot); changed = true; }
    if (constantOrderStatus1003.name !== "Cancelled") { constantOrderStatus1003.updateName("Cancelled"); changed = true; }
    if (constantOrderStatus1003.code !== "CANCELLED") { constantOrderStatus1003.updateCode("CANCELLED"); changed = true; }
    if (constantOrderStatus1003.displayOrder !== 3) { constantOrderStatus1003.updateDisplayOrder(3); changed = true; }
    if (changed) await constantOrderStatus1003.auditAs('reconcile model constant OrderStatus(1003)').save(context);
  }
}
