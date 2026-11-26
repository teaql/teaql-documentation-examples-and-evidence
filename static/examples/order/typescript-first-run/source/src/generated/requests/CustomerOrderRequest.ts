import { EntityRoot, SelectQuery, SmartList, TeaQLDataService, UserContext, executeRelationFacets } from '../../teaql-ts';
import { CustomerOrder } from '../models/CustomerOrder';
import { mergeGeneratedScalarSearch, DynamicSearchWarning, QueryIntent } from 'teaql-ts';
import { GENERATED_SEARCH_MODELS } from '../../generated-search-models';



export class CustomerOrderRequest {
    private query: SelectQuery;
    private filters: any[] = [];
    private _purpose: string | undefined;
    private _comment: string | undefined;
    private _pageCountAlias: string | undefined;
    private _pageCountMethod: "count" | "countAs" | undefined;
    private _dynamicSearchWarnings: DynamicSearchWarning[] = [];

    constructor(minimal = false) {
        this.query = new SelectQuery("CustomerOrder");
        this.filters.push({ version: { "$gte": 1 } });
        if (minimal) {
            this.selectId();
            this.selectVersion();
        }
        else this.selectSelfFields();
    }

    comment(c: string): this {
        this.query.comment(c);
        this._comment = c;
        return this;
    }

    filterByJson(source: unknown, warn?: (warning: DynamicSearchWarning) => void): this {
        const base = this.query.clone();
        if (this.filters.length > 0) base.filter({ "$and": this.filters });
        const merged = mergeGeneratedScalarSearch(base, source, GENERATED_SEARCH_MODELS, warn);
        this.query = merged.query as SelectQuery;
        this.filters = this.query.filterCondition ? [this.query.filterCondition] : [];
        this._dynamicSearchWarnings.push(...merged.warnings);
        return this;
    }

    get dynamicSearchWarnings(): readonly DynamicSearchWarning[] {
        return this._dynamicSearchWarnings.map(warning => ({ ...warning }));
    }

    purpose(p: string): ExecutableCustomerOrderRequest {
        this.query.purpose(p);
        this._purpose = p;
        return new ExecutableCustomerOrderRequest(
            (context) => context.withQueryRequest(this.query, () => this.executeForListInternal(context)),
            (context) => context.withQueryRequest(this.query, () => this.executeForRowsInternal(context)),
            (context, chunkSize) => this.executeForStreamInternal(context, chunkSize),
            () => this.limit(1),
            (c) => this.comment(c),
            () => this.ensureIntent());
    }

    optimizeForContinuousPageFetch(): this {
        this.query.optimizeForContinuousPageFetch();
        return this;
    }

    optimizeForContinuousPageFetchWith(namespace: string, ttlSeconds: number): this {
        this.query.optimizeForContinuousPageFetchWith(namespace, ttlSeconds);
        return this;
    }

    optimizePaginationWithIdSet(): this {
        this.query.optimizePaginationWithIdSet();
        return this;
    }

    optimizePaginationWithIdSetConfig(namespace: string, ttlSeconds: number, maxIds: number): this {
        this.query.optimizePaginationWithIdSetConfig(namespace, ttlSeconds, maxIds);
        return this;
    }

    topNProbeParentThreshold(threshold: number): this {
        this.query.topNProbeParentThreshold(threshold);
        return this;
    }

    limit(n: number): this {
        this.query.limit(n);
        return this;
    }

    offset(n: number): this {
        this.query.offset(n);
        return this;
    }

    toQuery(): SelectQuery {
        if (this.filters.length > 0) {
            this.query.filter({ "$and": this.filters });
        }
        return this.query;
    }

    withDeletedRows(): this {
        this.filters = this.filters.filter(filter => !("version" in filter));
        return this;
    }

    deletedRowsOnly(): this {
        this.withDeletedRows();
        this.filters.push({ version: { "$lte": -1 } });
        return this;
    }

    selectSelfFields(): this {
        this.query.select(["id", "commercePlatform", "orderStatus", "orderNumber", "buyerReference", "currencyCode", "totalMinor", "orderNote", "createTime", "updateTime", "version"]);
        return this;
    }

    selectId(): this {
        this.query.select(["id"]);
        return this;
    }



    selectOrderNumber(): this {
        this.query.select(["orderNumber"]);
        return this;
    }

    selectBuyerReference(): this {
        this.query.select(["buyerReference"]);
        return this;
    }

    selectCurrencyCode(): this {
        this.query.select(["currencyCode"]);
        return this;
    }

    selectTotalMinor(): this {
        this.query.select(["totalMinor"]);
        return this;
    }

    selectOrderNote(): this {
        this.query.select(["orderNote"]);
        return this;
    }

    selectCreateTime(): this {
        this.query.select(["createTime"]);
        return this;
    }

    selectUpdateTime(): this {
        this.query.select(["updateTime"]);
        return this;
    }

    selectVersion(): this {
        this.query.select(["version"]);
        return this;
    }


    selectCommercePlatformWith(request: { toQuery(): SelectQuery }): this {
        this.query.select(["commercePlatform"]);
        this.query.relationQuery(
            "commercePlatform", request.toQuery(), "commercePlatform", "id", false,
            { kind: "relation-select", method: "selectCommercePlatformWith", relation: "commercePlatform" });
        return this;
    }
    selectOrderStatusWith(request: { toQuery(): SelectQuery }): this {
        this.query.select(["orderStatus"]);
        this.query.relationQuery(
            "orderStatus", request.toQuery(), "orderStatus", "id", false,
            { kind: "relation-select", method: "selectOrderStatusWith", relation: "orderStatus" });
        return this;
    }

    withCommercePlatformMatching(request: { toQuery(): SelectQuery }): this {
        this.filters.push({
            "commercePlatform": {
                "$inSubquery": { query: request.toQuery(), field: "id" },
            },
        });
        return this;
    }

    withoutCommercePlatformMatching(request: { toQuery(): SelectQuery }): this {
        this.filters.push({
            "commercePlatform": {
                "$notInSubquery": { query: request.toQuery(), field: "id" },
            },
        });
        return this;
    }
    withOrderStatusMatching(request: { toQuery(): SelectQuery }): this {
        this.filters.push({
            "orderStatus": {
                "$inSubquery": { query: request.toQuery(), field: "id" },
            },
        });
        return this;
    }

    withoutOrderStatusMatching(request: { toQuery(): SelectQuery }): this {
        this.filters.push({
            "orderStatus": {
                "$notInSubquery": { query: request.toQuery(), field: "id" },
            },
        });
        return this;
    }

    selectOrderItemListWith(request: { toQuery(): SelectQuery }): this {
        this.query.relationQuery(
            "orderItemList", request.toQuery(), "id", "customerOrder", true,
            { kind: "relation-select", method: "selectOrderItemListWith", relation: "orderItemList" });
        return this;
    }

    haveOrderItems(): this {
        return this.withOrderItemListMatching({
            toQuery: () => new SelectQuery("OrderItem"),
        });
    }

    haveNoOrderItems(): this {
        return this.withoutOrderItemListMatching({
            toQuery: () => new SelectQuery("OrderItem"),
        });
    }

    withOrderItemListMatching(request: { toQuery(): SelectQuery }): this {
        this.filters.push({
            "id": {
                "$inSubquery": {
                    query: request.toQuery(), field: "customerOrder",
                },
            },
        });
        return this;
    }

    withoutOrderItemListMatching(request: { toQuery(): SelectQuery }): this {
        this.filters.push({
            "id": {
                "$notInSubquery": {
                    query: request.toQuery(), field: "customerOrder",
                },
            },
        });
        return this;
    }

    countOrderItems(): this {
        return this.countOrderItemsAs("countOrderItems");
    }

    countOrderItemsAs(alias: string): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        this.countOrderItemsWith(alias, { toQuery: () => query });
        this.query.relationAggregates[this.query.relationAggregates.length - 1].operation = {
            kind: "relation-count", method: "countOrderItemsAs", relation: "orderItemList", alias };
        return this;
    }

    countOrderItemsWith(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("Count", "id", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "relation-count", method: "countOrderItemsWith", relation: "orderItemList", alias });
        return this;
    }

    minQuantityOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.minQuantityOfOrderItemsAs(
            "minOfQuantityOfOrderItems", { toQuery: () => query });
    }

    minQuantityOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("min", "quantity", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "minQuantityOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    maxQuantityOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.maxQuantityOfOrderItemsAs(
            "maxOfQuantityOfOrderItems", { toQuery: () => query });
    }

    maxQuantityOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("max", "quantity", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "maxQuantityOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    sumQuantityOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.sumQuantityOfOrderItemsAs(
            "sumOfQuantityOfOrderItems", { toQuery: () => query });
    }

    sumQuantityOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("sum", "quantity", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "sumQuantityOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    avgQuantityOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.avgQuantityOfOrderItemsAs(
            "avgOfQuantityOfOrderItems", { toQuery: () => query });
    }

    avgQuantityOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("avg", "quantity", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "avgQuantityOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    standardDeviationQuantityOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.standardDeviationQuantityOfOrderItemsAs(
            "standardDeviationOfQuantityOfOrderItems", { toQuery: () => query });
    }

    standardDeviationQuantityOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("stddev", "quantity", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "standardDeviationQuantityOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    squareRootOfPopulationStandardDeviationQuantityOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.squareRootOfPopulationStandardDeviationQuantityOfOrderItemsAs(
            "squareRootOfPopulationStandardDeviationOfQuantityOfOrderItems", { toQuery: () => query });
    }

    squareRootOfPopulationStandardDeviationQuantityOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("stddev_pop", "quantity", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "squareRootOfPopulationStandardDeviationQuantityOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    sampleVarianceQuantityOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.sampleVarianceQuantityOfOrderItemsAs(
            "sampleVarianceOfQuantityOfOrderItems", { toQuery: () => query });
    }

    sampleVarianceQuantityOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("var_samp", "quantity", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "sampleVarianceQuantityOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    samplePopulationVarianceQuantityOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.samplePopulationVarianceQuantityOfOrderItemsAs(
            "samplePopulationVarianceOfQuantityOfOrderItems", { toQuery: () => query });
    }

    samplePopulationVarianceQuantityOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("var_pop", "quantity", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "samplePopulationVarianceQuantityOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    minUnitPriceMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.minUnitPriceMinorOfOrderItemsAs(
            "minOfUnitPriceMinorOfOrderItems", { toQuery: () => query });
    }

    minUnitPriceMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("min", "unitPriceMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "minUnitPriceMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    maxUnitPriceMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.maxUnitPriceMinorOfOrderItemsAs(
            "maxOfUnitPriceMinorOfOrderItems", { toQuery: () => query });
    }

    maxUnitPriceMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("max", "unitPriceMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "maxUnitPriceMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    sumUnitPriceMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.sumUnitPriceMinorOfOrderItemsAs(
            "sumOfUnitPriceMinorOfOrderItems", { toQuery: () => query });
    }

    sumUnitPriceMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("sum", "unitPriceMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "sumUnitPriceMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    avgUnitPriceMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.avgUnitPriceMinorOfOrderItemsAs(
            "avgOfUnitPriceMinorOfOrderItems", { toQuery: () => query });
    }

    avgUnitPriceMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("avg", "unitPriceMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "avgUnitPriceMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    standardDeviationUnitPriceMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.standardDeviationUnitPriceMinorOfOrderItemsAs(
            "standardDeviationOfUnitPriceMinorOfOrderItems", { toQuery: () => query });
    }

    standardDeviationUnitPriceMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("stddev", "unitPriceMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "standardDeviationUnitPriceMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItemsAs(
            "squareRootOfPopulationStandardDeviationOfUnitPriceMinorOfOrderItems", { toQuery: () => query });
    }

    squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("stddev_pop", "unitPriceMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "squareRootOfPopulationStandardDeviationUnitPriceMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    sampleVarianceUnitPriceMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.sampleVarianceUnitPriceMinorOfOrderItemsAs(
            "sampleVarianceOfUnitPriceMinorOfOrderItems", { toQuery: () => query });
    }

    sampleVarianceUnitPriceMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("var_samp", "unitPriceMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "sampleVarianceUnitPriceMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    samplePopulationVarianceUnitPriceMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.samplePopulationVarianceUnitPriceMinorOfOrderItemsAs(
            "samplePopulationVarianceOfUnitPriceMinorOfOrderItems", { toQuery: () => query });
    }

    samplePopulationVarianceUnitPriceMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("var_pop", "unitPriceMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "samplePopulationVarianceUnitPriceMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    minLineTotalMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.minLineTotalMinorOfOrderItemsAs(
            "minOfLineTotalMinorOfOrderItems", { toQuery: () => query });
    }

    minLineTotalMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("min", "lineTotalMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "minLineTotalMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    maxLineTotalMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.maxLineTotalMinorOfOrderItemsAs(
            "maxOfLineTotalMinorOfOrderItems", { toQuery: () => query });
    }

    maxLineTotalMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("max", "lineTotalMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "maxLineTotalMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    sumLineTotalMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.sumLineTotalMinorOfOrderItemsAs(
            "sumOfLineTotalMinorOfOrderItems", { toQuery: () => query });
    }

    sumLineTotalMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("sum", "lineTotalMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "sumLineTotalMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    avgLineTotalMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.avgLineTotalMinorOfOrderItemsAs(
            "avgOfLineTotalMinorOfOrderItems", { toQuery: () => query });
    }

    avgLineTotalMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("avg", "lineTotalMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "avgLineTotalMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    standardDeviationLineTotalMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.standardDeviationLineTotalMinorOfOrderItemsAs(
            "standardDeviationOfLineTotalMinorOfOrderItems", { toQuery: () => query });
    }

    standardDeviationLineTotalMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("stddev", "lineTotalMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "standardDeviationLineTotalMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItemsAs(
            "squareRootOfPopulationStandardDeviationOfLineTotalMinorOfOrderItems", { toQuery: () => query });
    }

    squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("stddev_pop", "lineTotalMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "squareRootOfPopulationStandardDeviationLineTotalMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    sampleVarianceLineTotalMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.sampleVarianceLineTotalMinorOfOrderItemsAs(
            "sampleVarianceOfLineTotalMinorOfOrderItems", { toQuery: () => query });
    }

    sampleVarianceLineTotalMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("var_samp", "lineTotalMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "sampleVarianceLineTotalMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }
    samplePopulationVarianceLineTotalMinorOfOrderItems(): this {
        const query = new SelectQuery("OrderItem").filter({ version: { "$gte": 1 } });
        return this.samplePopulationVarianceLineTotalMinorOfOrderItemsAs(
            "samplePopulationVarianceOfLineTotalMinorOfOrderItems", { toQuery: () => query });
    }

    samplePopulationVarianceLineTotalMinorOfOrderItemsAs(alias: string, child: { toQuery(): SelectQuery }): this {
        const query = child.toQuery().clone();
        query.aggregateItems = [];
        query.aggregate("var_pop", "lineTotalMinor", alias);
        this.query.relationAggregate("orderItemList", alias, query, true,
            { kind: "aggregate", method: "samplePopulationVarianceLineTotalMinorOfOrderItemsAs", relation: "orderItemList", alias });
        return this;
    }

        withIdIs(val: any): this {
            this.filters.push({ "id": { "$eq": val } });
            return this;
        }

        withIdIsNot(val: any): this {
            this.filters.push({ "id": { "$ne": val } });
            return this;
        }

        withIdIn(...vals: any[]): this {
            this.filters.push({ "id": { "$in": vals } });
            return this;
        }

        withIdNotIn(...vals: any[]): this {
            this.filters.push({ "id": { "$notIn": vals } });
            return this;
        }

        withIdGreaterThan(val: any): this {
            this.filters.push({ "id": { "$gt": val } });
            return this;
        }

        withIdGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "id": { "$gte": val } });
            return this;
        }

        withIdLessThan(val: any): this {
            this.filters.push({ "id": { "$lt": val } });
            return this;
        }

        withIdLessThanOrEqualTo(val: any): this {
            this.filters.push({ "id": { "$lte": val } });
            return this;
        }

        withIdBetween(lower: any, upper: any): this {
            this.filters.push({ "id": { "$between": [lower, upper] } });
            return this;
        }

        withIdIsKnown(): this {
            this.filters.push({ "id": { "$isNull": false } });
            return this;
        }

        withIdIsUnknown(): this {
            this.filters.push({ "id": { "$isNull": true } });
            return this;
        }

        filterByCommercePlatform(val: any): this {
            this.filters.push({ "commercePlatform": { "$eq": val } });
            return this;
        }

        filterByCommercePlatformIn(...vals: any[]): this {
            this.filters.push({ "commercePlatform": { "$in": vals } });
            return this;
        }

        withCommercePlatformIsKnown(): this {
            this.filters.push({ "commercePlatform": { "$isNull": false } });
            return this;
        }

        withCommercePlatformIsUnknown(): this {
            this.filters.push({ "commercePlatform": { "$isNull": true } });
            return this;
        }

        filterByOrderStatus(val: any): this {
            this.filters.push({ "orderStatus": { "$eq": val } });
            return this;
        }

        filterByOrderStatusIn(...vals: any[]): this {
            this.filters.push({ "orderStatus": { "$in": vals } });
            return this;
        }

        withOrderStatusIsKnown(): this {
            this.filters.push({ "orderStatus": { "$isNull": false } });
            return this;
        }

        withOrderStatusIsUnknown(): this {
            this.filters.push({ "orderStatus": { "$isNull": true } });
            return this;
        }
        withOrderStatusIsDraft(): this {
            this.filters.push({ "orderStatus": { "$eq": "1001" } });
            return this;
        }
        withOrderStatusIsConfirmed(): this {
            this.filters.push({ "orderStatus": { "$eq": "1002" } });
            return this;
        }
        withOrderStatusIsCancelled(): this {
            this.filters.push({ "orderStatus": { "$eq": "1003" } });
            return this;
        }

        withOrderNumberContaining(val: string): this {
            this.filters.push({ "orderNumber": { "$contains": val } });
            return this;
        }

        withOrderNumberIs(val: string): this {
            this.filters.push({ "orderNumber": { "$eq": val } });
            return this;
        }

        withOrderNumberIsNot(val: any): this {
            this.filters.push({ "orderNumber": { "$ne": val } });
            return this;
        }

        withOrderNumberIn(...vals: any[]): this {
            this.filters.push({ "orderNumber": { "$in": vals } });
            return this;
        }

        withOrderNumberNotIn(...vals: any[]): this {
            this.filters.push({ "orderNumber": { "$notIn": vals } });
            return this;
        }

        withOrderNumberGreaterThan(val: any): this {
            this.filters.push({ "orderNumber": { "$gt": val } });
            return this;
        }

        withOrderNumberGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "orderNumber": { "$gte": val } });
            return this;
        }

        withOrderNumberLessThan(val: any): this {
            this.filters.push({ "orderNumber": { "$lt": val } });
            return this;
        }

        withOrderNumberLessThanOrEqualTo(val: any): this {
            this.filters.push({ "orderNumber": { "$lte": val } });
            return this;
        }

        withOrderNumberBetween(lower: any, upper: any): this {
            this.filters.push({ "orderNumber": { "$between": [lower, upper] } });
            return this;
        }

        withOrderNumberIsKnown(): this {
            this.filters.push({ "orderNumber": { "$isNull": false } });
            return this;
        }

        withOrderNumberIsUnknown(): this {
            this.filters.push({ "orderNumber": { "$isNull": true } });
            return this;
        }
        withOrderNumberNotContaining(val: string): this {
            this.filters.push({ "orderNumber": { "$notContains": val } });
            return this;
        }

        withOrderNumberStartingWith(val: string): this {
            this.filters.push({ "orderNumber": { "$startsWith": val } });
            return this;
        }

        withOrderNumberNotStartingWith(val: string): this {
            this.filters.push({ "orderNumber": { "$notStartsWith": val } });
            return this;
        }

        withOrderNumberEndingWith(val: string): this {
            this.filters.push({ "orderNumber": { "$endsWith": val } });
            return this;
        }

        withOrderNumberNotEndingWith(val: string): this {
            this.filters.push({ "orderNumber": { "$notEndsWith": val } });
            return this;
        }

        withOrderNumberSoundingLike(val: string): this {
            this.filters.push({ "orderNumber": { "$soundLike": val } });
            return this;
        }

        withBuyerReferenceContaining(val: string): this {
            this.filters.push({ "buyerReference": { "$contains": val } });
            return this;
        }

        withBuyerReferenceIs(val: string): this {
            this.filters.push({ "buyerReference": { "$eq": val } });
            return this;
        }

        withBuyerReferenceIsNot(val: any): this {
            this.filters.push({ "buyerReference": { "$ne": val } });
            return this;
        }

        withBuyerReferenceIn(...vals: any[]): this {
            this.filters.push({ "buyerReference": { "$in": vals } });
            return this;
        }

        withBuyerReferenceNotIn(...vals: any[]): this {
            this.filters.push({ "buyerReference": { "$notIn": vals } });
            return this;
        }

        withBuyerReferenceGreaterThan(val: any): this {
            this.filters.push({ "buyerReference": { "$gt": val } });
            return this;
        }

        withBuyerReferenceGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "buyerReference": { "$gte": val } });
            return this;
        }

        withBuyerReferenceLessThan(val: any): this {
            this.filters.push({ "buyerReference": { "$lt": val } });
            return this;
        }

        withBuyerReferenceLessThanOrEqualTo(val: any): this {
            this.filters.push({ "buyerReference": { "$lte": val } });
            return this;
        }

        withBuyerReferenceBetween(lower: any, upper: any): this {
            this.filters.push({ "buyerReference": { "$between": [lower, upper] } });
            return this;
        }

        withBuyerReferenceIsKnown(): this {
            this.filters.push({ "buyerReference": { "$isNull": false } });
            return this;
        }

        withBuyerReferenceIsUnknown(): this {
            this.filters.push({ "buyerReference": { "$isNull": true } });
            return this;
        }
        withBuyerReferenceNotContaining(val: string): this {
            this.filters.push({ "buyerReference": { "$notContains": val } });
            return this;
        }

        withBuyerReferenceStartingWith(val: string): this {
            this.filters.push({ "buyerReference": { "$startsWith": val } });
            return this;
        }

        withBuyerReferenceNotStartingWith(val: string): this {
            this.filters.push({ "buyerReference": { "$notStartsWith": val } });
            return this;
        }

        withBuyerReferenceEndingWith(val: string): this {
            this.filters.push({ "buyerReference": { "$endsWith": val } });
            return this;
        }

        withBuyerReferenceNotEndingWith(val: string): this {
            this.filters.push({ "buyerReference": { "$notEndsWith": val } });
            return this;
        }

        withBuyerReferenceSoundingLike(val: string): this {
            this.filters.push({ "buyerReference": { "$soundLike": val } });
            return this;
        }

        withCurrencyCodeContaining(val: string): this {
            this.filters.push({ "currencyCode": { "$contains": val } });
            return this;
        }

        withCurrencyCodeIs(val: string): this {
            this.filters.push({ "currencyCode": { "$eq": val } });
            return this;
        }

        withCurrencyCodeIsNot(val: any): this {
            this.filters.push({ "currencyCode": { "$ne": val } });
            return this;
        }

        withCurrencyCodeIn(...vals: any[]): this {
            this.filters.push({ "currencyCode": { "$in": vals } });
            return this;
        }

        withCurrencyCodeNotIn(...vals: any[]): this {
            this.filters.push({ "currencyCode": { "$notIn": vals } });
            return this;
        }

        withCurrencyCodeGreaterThan(val: any): this {
            this.filters.push({ "currencyCode": { "$gt": val } });
            return this;
        }

        withCurrencyCodeGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "currencyCode": { "$gte": val } });
            return this;
        }

        withCurrencyCodeLessThan(val: any): this {
            this.filters.push({ "currencyCode": { "$lt": val } });
            return this;
        }

        withCurrencyCodeLessThanOrEqualTo(val: any): this {
            this.filters.push({ "currencyCode": { "$lte": val } });
            return this;
        }

        withCurrencyCodeBetween(lower: any, upper: any): this {
            this.filters.push({ "currencyCode": { "$between": [lower, upper] } });
            return this;
        }

        withCurrencyCodeIsKnown(): this {
            this.filters.push({ "currencyCode": { "$isNull": false } });
            return this;
        }

        withCurrencyCodeIsUnknown(): this {
            this.filters.push({ "currencyCode": { "$isNull": true } });
            return this;
        }
        withCurrencyCodeNotContaining(val: string): this {
            this.filters.push({ "currencyCode": { "$notContains": val } });
            return this;
        }

        withCurrencyCodeStartingWith(val: string): this {
            this.filters.push({ "currencyCode": { "$startsWith": val } });
            return this;
        }

        withCurrencyCodeNotStartingWith(val: string): this {
            this.filters.push({ "currencyCode": { "$notStartsWith": val } });
            return this;
        }

        withCurrencyCodeEndingWith(val: string): this {
            this.filters.push({ "currencyCode": { "$endsWith": val } });
            return this;
        }

        withCurrencyCodeNotEndingWith(val: string): this {
            this.filters.push({ "currencyCode": { "$notEndsWith": val } });
            return this;
        }

        withCurrencyCodeSoundingLike(val: string): this {
            this.filters.push({ "currencyCode": { "$soundLike": val } });
            return this;
        }

        withTotalMinorIs(val: any): this {
            this.filters.push({ "totalMinor": { "$eq": val } });
            return this;
        }

        withTotalMinorIsNot(val: any): this {
            this.filters.push({ "totalMinor": { "$ne": val } });
            return this;
        }

        withTotalMinorIn(...vals: any[]): this {
            this.filters.push({ "totalMinor": { "$in": vals } });
            return this;
        }

        withTotalMinorNotIn(...vals: any[]): this {
            this.filters.push({ "totalMinor": { "$notIn": vals } });
            return this;
        }

        withTotalMinorGreaterThan(val: any): this {
            this.filters.push({ "totalMinor": { "$gt": val } });
            return this;
        }

        withTotalMinorGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "totalMinor": { "$gte": val } });
            return this;
        }

        withTotalMinorLessThan(val: any): this {
            this.filters.push({ "totalMinor": { "$lt": val } });
            return this;
        }

        withTotalMinorLessThanOrEqualTo(val: any): this {
            this.filters.push({ "totalMinor": { "$lte": val } });
            return this;
        }

        withTotalMinorBetween(lower: any, upper: any): this {
            this.filters.push({ "totalMinor": { "$between": [lower, upper] } });
            return this;
        }

        withTotalMinorIsKnown(): this {
            this.filters.push({ "totalMinor": { "$isNull": false } });
            return this;
        }

        withTotalMinorIsUnknown(): this {
            this.filters.push({ "totalMinor": { "$isNull": true } });
            return this;
        }

        withOrderNoteContaining(val: string): this {
            this.filters.push({ "orderNote": { "$contains": val } });
            return this;
        }

        withOrderNoteIs(val: string): this {
            this.filters.push({ "orderNote": { "$eq": val } });
            return this;
        }

        withOrderNoteIsNot(val: any): this {
            this.filters.push({ "orderNote": { "$ne": val } });
            return this;
        }

        withOrderNoteIn(...vals: any[]): this {
            this.filters.push({ "orderNote": { "$in": vals } });
            return this;
        }

        withOrderNoteNotIn(...vals: any[]): this {
            this.filters.push({ "orderNote": { "$notIn": vals } });
            return this;
        }

        withOrderNoteGreaterThan(val: any): this {
            this.filters.push({ "orderNote": { "$gt": val } });
            return this;
        }

        withOrderNoteGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "orderNote": { "$gte": val } });
            return this;
        }

        withOrderNoteLessThan(val: any): this {
            this.filters.push({ "orderNote": { "$lt": val } });
            return this;
        }

        withOrderNoteLessThanOrEqualTo(val: any): this {
            this.filters.push({ "orderNote": { "$lte": val } });
            return this;
        }

        withOrderNoteBetween(lower: any, upper: any): this {
            this.filters.push({ "orderNote": { "$between": [lower, upper] } });
            return this;
        }

        withOrderNoteIsKnown(): this {
            this.filters.push({ "orderNote": { "$isNull": false } });
            return this;
        }

        withOrderNoteIsUnknown(): this {
            this.filters.push({ "orderNote": { "$isNull": true } });
            return this;
        }
        withOrderNoteNotContaining(val: string): this {
            this.filters.push({ "orderNote": { "$notContains": val } });
            return this;
        }

        withOrderNoteStartingWith(val: string): this {
            this.filters.push({ "orderNote": { "$startsWith": val } });
            return this;
        }

        withOrderNoteNotStartingWith(val: string): this {
            this.filters.push({ "orderNote": { "$notStartsWith": val } });
            return this;
        }

        withOrderNoteEndingWith(val: string): this {
            this.filters.push({ "orderNote": { "$endsWith": val } });
            return this;
        }

        withOrderNoteNotEndingWith(val: string): this {
            this.filters.push({ "orderNote": { "$notEndsWith": val } });
            return this;
        }

        withOrderNoteSoundingLike(val: string): this {
            this.filters.push({ "orderNote": { "$soundLike": val } });
            return this;
        }

        withCreateTimeIs(val: any): this {
            this.filters.push({ "createTime": { "$eq": val } });
            return this;
        }

        withCreateTimeIsNot(val: any): this {
            this.filters.push({ "createTime": { "$ne": val } });
            return this;
        }

        withCreateTimeIn(...vals: any[]): this {
            this.filters.push({ "createTime": { "$in": vals } });
            return this;
        }

        withCreateTimeNotIn(...vals: any[]): this {
            this.filters.push({ "createTime": { "$notIn": vals } });
            return this;
        }

        withCreateTimeGreaterThan(val: any): this {
            this.filters.push({ "createTime": { "$gt": val } });
            return this;
        }

        withCreateTimeGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "createTime": { "$gte": val } });
            return this;
        }

        withCreateTimeLessThan(val: any): this {
            this.filters.push({ "createTime": { "$lt": val } });
            return this;
        }

        withCreateTimeLessThanOrEqualTo(val: any): this {
            this.filters.push({ "createTime": { "$lte": val } });
            return this;
        }

        withCreateTimeBetween(lower: any, upper: any): this {
            this.filters.push({ "createTime": { "$between": [lower, upper] } });
            return this;
        }

        withCreateTimeIsKnown(): this {
            this.filters.push({ "createTime": { "$isNull": false } });
            return this;
        }

        withCreateTimeIsUnknown(): this {
            this.filters.push({ "createTime": { "$isNull": true } });
            return this;
        }

        withUpdateTimeIs(val: any): this {
            this.filters.push({ "updateTime": { "$eq": val } });
            return this;
        }

        withUpdateTimeIsNot(val: any): this {
            this.filters.push({ "updateTime": { "$ne": val } });
            return this;
        }

        withUpdateTimeIn(...vals: any[]): this {
            this.filters.push({ "updateTime": { "$in": vals } });
            return this;
        }

        withUpdateTimeNotIn(...vals: any[]): this {
            this.filters.push({ "updateTime": { "$notIn": vals } });
            return this;
        }

        withUpdateTimeGreaterThan(val: any): this {
            this.filters.push({ "updateTime": { "$gt": val } });
            return this;
        }

        withUpdateTimeGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "updateTime": { "$gte": val } });
            return this;
        }

        withUpdateTimeLessThan(val: any): this {
            this.filters.push({ "updateTime": { "$lt": val } });
            return this;
        }

        withUpdateTimeLessThanOrEqualTo(val: any): this {
            this.filters.push({ "updateTime": { "$lte": val } });
            return this;
        }

        withUpdateTimeBetween(lower: any, upper: any): this {
            this.filters.push({ "updateTime": { "$between": [lower, upper] } });
            return this;
        }

        withUpdateTimeIsKnown(): this {
            this.filters.push({ "updateTime": { "$isNull": false } });
            return this;
        }

        withUpdateTimeIsUnknown(): this {
            this.filters.push({ "updateTime": { "$isNull": true } });
            return this;
        }

        withVersionIs(val: any): this {
            this.filters.push({ "version": { "$eq": val } });
            return this;
        }

        withVersionIsNot(val: any): this {
            this.filters.push({ "version": { "$ne": val } });
            return this;
        }

        withVersionIn(...vals: any[]): this {
            this.filters.push({ "version": { "$in": vals } });
            return this;
        }

        withVersionNotIn(...vals: any[]): this {
            this.filters.push({ "version": { "$notIn": vals } });
            return this;
        }

        withVersionGreaterThan(val: any): this {
            this.filters.push({ "version": { "$gt": val } });
            return this;
        }

        withVersionGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "version": { "$gte": val } });
            return this;
        }

        withVersionLessThan(val: any): this {
            this.filters.push({ "version": { "$lt": val } });
            return this;
        }

        withVersionLessThanOrEqualTo(val: any): this {
            this.filters.push({ "version": { "$lte": val } });
            return this;
        }

        withVersionBetween(lower: any, upper: any): this {
            this.filters.push({ "version": { "$between": [lower, upper] } });
            return this;
        }

        withVersionIsKnown(): this {
            this.filters.push({ "version": { "$isNull": false } });
            return this;
        }

        withVersionIsUnknown(): this {
            this.filters.push({ "version": { "$isNull": true } });
            return this;
        }

    orderByIdAscending(): this {
        this.query.orderBy("id", "asc");
        return this;
    }

    orderByIdDescending(): this {
        this.query.orderBy("id", "desc");
        return this;
    }



    orderByOrderNumberAscending(): this {
        this.query.orderBy("orderNumber", "asc");
        return this;
    }

    orderByOrderNumberDescending(): this {
        this.query.orderBy("orderNumber", "desc");
        return this;
    }

    orderByBuyerReferenceAscending(): this {
        this.query.orderBy("buyerReference", "asc");
        return this;
    }

    orderByBuyerReferenceDescending(): this {
        this.query.orderBy("buyerReference", "desc");
        return this;
    }

    orderByCurrencyCodeAscending(): this {
        this.query.orderBy("currencyCode", "asc");
        return this;
    }

    orderByCurrencyCodeDescending(): this {
        this.query.orderBy("currencyCode", "desc");
        return this;
    }

    orderByTotalMinorAscending(): this {
        this.query.orderBy("totalMinor", "asc");
        return this;
    }

    orderByTotalMinorDescending(): this {
        this.query.orderBy("totalMinor", "desc");
        return this;
    }

    orderByOrderNoteAscending(): this {
        this.query.orderBy("orderNote", "asc");
        return this;
    }

    orderByOrderNoteDescending(): this {
        this.query.orderBy("orderNote", "desc");
        return this;
    }

    orderByCreateTimeAscending(): this {
        this.query.orderBy("createTime", "asc");
        return this;
    }

    orderByCreateTimeDescending(): this {
        this.query.orderBy("createTime", "desc");
        return this;
    }

    orderByUpdateTimeAscending(): this {
        this.query.orderBy("updateTime", "asc");
        return this;
    }

    orderByUpdateTimeDescending(): this {
        this.query.orderBy("updateTime", "desc");
        return this;
    }

    orderByVersionAscending(): this {
        this.query.orderBy("version", "asc");
        return this;
    }

    orderByVersionDescending(): this {
        this.query.orderBy("version", "desc");
        return this;
    }


    // --- Aggregations ---
    count(): this {
        this.query.aggregate("Count", "id", "count");
        this._pageCountAlias = "count";
        this._pageCountMethod = "count";
        return this;
    }

    countAs(retName: string): this {
        this.query.aggregate("Count", "id", retName);
        this._pageCountAlias = retName;
        this._pageCountMethod = "countAs";
        return this;
    }

    minTotalMinor(): this {
        return this.minTotalMinorAs("minOfTotalMinor");
    }

    minTotalMinorAs(retName: string): this {
        this.query.aggregate("min", "totalMinor", retName);
        return this;
    }
    maxTotalMinor(): this {
        return this.maxTotalMinorAs("maxOfTotalMinor");
    }

    maxTotalMinorAs(retName: string): this {
        this.query.aggregate("max", "totalMinor", retName);
        return this;
    }
    sumTotalMinor(): this {
        return this.sumTotalMinorAs("sumOfTotalMinor");
    }

    sumTotalMinorAs(retName: string): this {
        this.query.aggregate("sum", "totalMinor", retName);
        return this;
    }
    avgTotalMinor(): this {
        return this.avgTotalMinorAs("avgOfTotalMinor");
    }

    avgTotalMinorAs(retName: string): this {
        this.query.aggregate("avg", "totalMinor", retName);
        return this;
    }
    standardDeviationTotalMinor(): this {
        return this.standardDeviationTotalMinorAs("standardDeviationOfTotalMinor");
    }

    standardDeviationTotalMinorAs(retName: string): this {
        this.query.aggregate("stddev", "totalMinor", retName);
        return this;
    }
    squareRootOfPopulationStandardDeviationTotalMinor(): this {
        return this.squareRootOfPopulationStandardDeviationTotalMinorAs("squareRootOfPopulationStandardDeviationOfTotalMinor");
    }

    squareRootOfPopulationStandardDeviationTotalMinorAs(retName: string): this {
        this.query.aggregate("stddev_pop", "totalMinor", retName);
        return this;
    }
    sampleVarianceTotalMinor(): this {
        return this.sampleVarianceTotalMinorAs("sampleVarianceOfTotalMinor");
    }

    sampleVarianceTotalMinorAs(retName: string): this {
        this.query.aggregate("var_samp", "totalMinor", retName);
        return this;
    }
    samplePopulationVarianceTotalMinor(): this {
        return this.samplePopulationVarianceTotalMinorAs("samplePopulationVarianceOfTotalMinor");
    }

    samplePopulationVarianceTotalMinorAs(retName: string): this {
        this.query.aggregate("var_pop", "totalMinor", retName);
        return this;
    }

    // --- Group By ---
    groupById(): this {
        this.query.groupBy("id");
        return this;
    }

    groupByIdAs(retName: string): this {
        this.query.groupBy("id"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByCommercePlatform(): this {
        this.query.groupBy("commercePlatform");
        return this;
    }

    groupByCommercePlatformAs(retName: string): this {
        this.query.groupBy("commercePlatform"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByOrderStatus(): this {
        this.query.groupBy("orderStatus");
        return this;
    }

    groupByOrderStatusAs(retName: string): this {
        this.query.groupBy("orderStatus"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByOrderNumber(): this {
        this.query.groupBy("orderNumber");
        return this;
    }

    groupByOrderNumberAs(retName: string): this {
        this.query.groupBy("orderNumber"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByBuyerReference(): this {
        this.query.groupBy("buyerReference");
        return this;
    }

    groupByBuyerReferenceAs(retName: string): this {
        this.query.groupBy("buyerReference"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByCurrencyCode(): this {
        this.query.groupBy("currencyCode");
        return this;
    }

    groupByCurrencyCodeAs(retName: string): this {
        this.query.groupBy("currencyCode"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByTotalMinor(): this {
        this.query.groupBy("totalMinor");
        return this;
    }

    groupByTotalMinorAs(retName: string): this {
        this.query.groupBy("totalMinor"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByOrderNote(): this {
        this.query.groupBy("orderNote");
        return this;
    }

    groupByOrderNoteAs(retName: string): this {
        this.query.groupBy("orderNote"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByCreateTime(): this {
        this.query.groupBy("createTime");
        return this;
    }

    groupByCreateTimeAs(retName: string): this {
        this.query.groupBy("createTime"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByUpdateTime(): this {
        this.query.groupBy("updateTime");
        return this;
    }

    groupByUpdateTimeAs(retName: string): this {
        this.query.groupBy("updateTime"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByVersion(): this {
        this.query.groupBy("version");
        return this;
    }

    groupByVersionAs(retName: string): this {
        this.query.groupBy("version"); // In TS we don't alias group by yet natively
        return this;
    }

    // --- Facets ---
    facetByCommercePlatformAs(
        facetName: string,
        request: { toQuery(): SelectQuery },
        includeAllFacets = true,
    ): this {
        this.query.facetBy(facetName, "commercePlatform", request, includeAllFacets,
            { kind: "facet", method: "facetByCommercePlatformAs", relation: "commercePlatform", alias: facetName });
        return this;
    }

    facetByOrderStatusAs(
        facetName: string,
        request: { toQuery(): SelectQuery },
        includeAllFacets = true,
    ): this {
        this.query.facetBy(facetName, "orderStatus", request, includeAllFacets,
            { kind: "facet", method: "facetByOrderStatusAs", relation: "orderStatus", alias: facetName });
        return this;
    }


    private async executeForListInternal(context: UserContext): Promise<SmartList<CustomerOrder>> {
        this.ensureIntent();
        if (this._pageCountAlias !== undefined) return this.executeCountedListInternal(context);
        if (this.filters.length > 0) {
            this.query.filter({ "$and": this.filters });
        }

        const service = context.requireResource<TeaQLDataService>("dataService");
        const rows = await service.executeQuery(context.prepareQuery(this.query));
        const aggregateOnly = this.query.aggregateItems.length > 0 && this.query.groupByItems.length === 0;
        const data = aggregateOnly ? [] : rows.map((row: unknown) =>
            row instanceof CustomerOrder
                ? row
                : CustomerOrder.fromRecord(row as Record<string, unknown>, new EntityRoot()));
        const result = new SmartList<CustomerOrder>(data);
        if (aggregateOnly && rows[0]) Object.assign(result.aggregations, rows[0]);

        if (this.query.facets.length > 0) {
            result.facets = await executeRelationFacets(
                service, (query: any) => context.prepareQuery(query), this.query, this.query.facets);
        }

        return result;
    }

    private async executeForRowsInternal(context: UserContext): Promise<SmartList<Record<string, unknown>>> {
        this.ensureIntent();
        if (this.filters.length > 0) this.query.filter({ "$and": this.filters });
        const service = context.requireResource<TeaQLDataService>("dataService");
        return new SmartList<Record<string, unknown>>(
            await service.executeQuery(context.prepareQuery(this.query)) as Record<string, unknown>[]);
    }

    private async executeCountedListInternal(
        context: UserContext,
    ): Promise<SmartList<CustomerOrder>> {
        this.ensureIntent();
        if (this.filters.length > 0) this.query.filter({ "$and": this.filters });
        const service = context.requireResource<TeaQLDataService>("dataService");
        const preparedQuery = context.prepareQuery(this.query);
        const useIdSet = preparedQuery.localIdSetPaginationOptions() !== undefined;
        const countOperation = { kind: "named-count" as const,
            method: this._pageCountMethod ?? "count",
            ...(this._pageCountMethod === "countAs" ? { alias: this._pageCountAlias } : {}) };
        const totalCountBeforeRows = useIdSet ? undefined : await service.executeCount(
            preparedQuery, this._pageCountAlias, countOperation);
        const pageQuery = preparedQuery.clone();
        // A page count describes the full filtered set, not an aggregate-only page row.
        pageQuery.aggregateItems = pageQuery.aggregateItems.filter(item =>
            !(String(item.function).toLowerCase() === "count" && item.alias === this._pageCountAlias));
        const rows = await service.executeQuery(pageQuery);
        const totalCount = useIdSet && context.idSetPaginationCountAccuracy === "EXACT"
            ? context.idSetPaginationCount!
            : (totalCountBeforeRows ?? await service.executeCount(preparedQuery, this._pageCountAlias, countOperation));
        const data = new SmartList(rows.map((row: unknown) =>
            row instanceof CustomerOrder
                ? row
                : CustomerOrder.fromRecord(row as Record<string, unknown>, new EntityRoot())));
        data.totalCount = totalCount;
        if (this._pageCountAlias !== undefined) data.aggregations[this._pageCountAlias] = totalCount;
        if (this.query.facets.length > 0) {
            data.facets = await executeRelationFacets(
                service, (query: any) => context.prepareQuery(query), preparedQuery, preparedQuery.facets);
        }
        return data;
    }

    private executeForStreamInternal(context: UserContext, chunkSize: number): AsyncIterable<CustomerOrder> {
        this.ensureIntent();
        if (this.filters.length > 0) this.query.filter({ "$and": this.filters });
        const service = context.requireResource<TeaQLDataService>("dataService");
        const preparedQuery = context.prepareQuery(this.query);
        // Prepare Context and capture the runtime request before returning a lazy iterator.
        const chunks = service.executeForStream(preparedQuery, chunkSize);
        return (async function* () {
            for await (const chunk of chunks) {
                for (const entity of chunk) {
                    yield entity instanceof CustomerOrder
                        ? entity
                        : CustomerOrder.fromRecord(entity as Record<string, unknown>, new EntityRoot());
                }
            }
        })();
    }

    private ensureIntent(): void {
        // Runtime owns validation, Unicode whitespace rules and typed diagnostics.
        new QueryIntent(this._comment, this._purpose);
    }

}

export class ExecutableCustomerOrderRequest {
    constructor(
        private readonly execute: (context: UserContext) => Promise<SmartList<CustomerOrder>>,
        private readonly executeRows: (context: UserContext) => Promise<SmartList<Record<string, unknown>>>,
        private readonly stream: (context: UserContext, chunkSize: number) => AsyncIterable<CustomerOrder>,
        private readonly limitOne: () => void,
        private readonly addComment: (comment: string) => void,
        private readonly ensureIntent: () => void,
    ) {}

    comment(c: string): this {
        this.addComment(c);
        return this;
    }

    newEntity(context: UserContext): CustomerOrder {
        this.ensureIntent();
        return new CustomerOrder();
    }

    executeForList(context: UserContext): Promise<SmartList<CustomerOrder>> {
        this.ensureIntent();
        return this.execute(context);
    }

    executeForRows(context: UserContext): Promise<SmartList<Record<string, unknown>>> {
        this.ensureIntent();
        return this.executeRows(context);
    }

    executeForStream(context: UserContext, chunkSize = 1000): AsyncIterable<CustomerOrder> {
        this.ensureIntent();
        return this.stream(context, chunkSize);
    }

    async executeForOne(context: UserContext): Promise<CustomerOrder | undefined> {
        this.limitOne();
        return (await this.executeForList(context))[0];
    }
}