import { EntityRoot, SelectQuery, SmartList, TeaQLDataService, UserContext, executeRelationFacets } from '../../teaql-ts';
import { OrderItem } from '../models/OrderItem';
import { mergeGeneratedScalarSearch, DynamicSearchWarning, QueryIntent } from 'teaql-ts';
import { GENERATED_SEARCH_MODELS } from '../../generated-search-models';



export class OrderItemRequest {
    private query: SelectQuery;
    private filters: any[] = [];
    private _purpose: string | undefined;
    private _comment: string | undefined;
    private _pageCountAlias: string | undefined;
    private _pageCountMethod: "count" | "countAs" | undefined;
    private _dynamicSearchWarnings: DynamicSearchWarning[] = [];

    constructor(minimal = false) {
        this.query = new SelectQuery("OrderItem");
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

    purpose(p: string): ExecutableOrderItemRequest {
        this.query.purpose(p);
        this._purpose = p;
        return new ExecutableOrderItemRequest(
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
        this.query.select(["id", "customerOrder", "skuCode", "productName", "quantity", "unitPriceMinor", "lineTotalMinor", "createTime", "updateTime", "version"]);
        return this;
    }

    selectId(): this {
        this.query.select(["id"]);
        return this;
    }


    selectSkuCode(): this {
        this.query.select(["skuCode"]);
        return this;
    }

    selectProductName(): this {
        this.query.select(["productName"]);
        return this;
    }

    selectQuantity(): this {
        this.query.select(["quantity"]);
        return this;
    }

    selectUnitPriceMinor(): this {
        this.query.select(["unitPriceMinor"]);
        return this;
    }

    selectLineTotalMinor(): this {
        this.query.select(["lineTotalMinor"]);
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


    selectCustomerOrderWith(request: { toQuery(): SelectQuery }): this {
        this.query.select(["customerOrder"]);
        this.query.relationQuery(
            "customerOrder", request.toQuery(), "customerOrder", "id", false,
            { kind: "relation-select", method: "selectCustomerOrderWith", relation: "customerOrder" });
        return this;
    }

    withCustomerOrderMatching(request: { toQuery(): SelectQuery }): this {
        this.filters.push({
            "customerOrder": {
                "$inSubquery": { query: request.toQuery(), field: "id" },
            },
        });
        return this;
    }

    withoutCustomerOrderMatching(request: { toQuery(): SelectQuery }): this {
        this.filters.push({
            "customerOrder": {
                "$notInSubquery": { query: request.toQuery(), field: "id" },
            },
        });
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

        filterByCustomerOrder(val: any): this {
            this.filters.push({ "customerOrder": { "$eq": val } });
            return this;
        }

        filterByCustomerOrderIn(...vals: any[]): this {
            this.filters.push({ "customerOrder": { "$in": vals } });
            return this;
        }

        withCustomerOrderIsKnown(): this {
            this.filters.push({ "customerOrder": { "$isNull": false } });
            return this;
        }

        withCustomerOrderIsUnknown(): this {
            this.filters.push({ "customerOrder": { "$isNull": true } });
            return this;
        }

        withSkuCodeContaining(val: string): this {
            this.filters.push({ "skuCode": { "$contains": val } });
            return this;
        }

        withSkuCodeIs(val: string): this {
            this.filters.push({ "skuCode": { "$eq": val } });
            return this;
        }

        withSkuCodeIsNot(val: any): this {
            this.filters.push({ "skuCode": { "$ne": val } });
            return this;
        }

        withSkuCodeIn(...vals: any[]): this {
            this.filters.push({ "skuCode": { "$in": vals } });
            return this;
        }

        withSkuCodeNotIn(...vals: any[]): this {
            this.filters.push({ "skuCode": { "$notIn": vals } });
            return this;
        }

        withSkuCodeGreaterThan(val: any): this {
            this.filters.push({ "skuCode": { "$gt": val } });
            return this;
        }

        withSkuCodeGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "skuCode": { "$gte": val } });
            return this;
        }

        withSkuCodeLessThan(val: any): this {
            this.filters.push({ "skuCode": { "$lt": val } });
            return this;
        }

        withSkuCodeLessThanOrEqualTo(val: any): this {
            this.filters.push({ "skuCode": { "$lte": val } });
            return this;
        }

        withSkuCodeBetween(lower: any, upper: any): this {
            this.filters.push({ "skuCode": { "$between": [lower, upper] } });
            return this;
        }

        withSkuCodeIsKnown(): this {
            this.filters.push({ "skuCode": { "$isNull": false } });
            return this;
        }

        withSkuCodeIsUnknown(): this {
            this.filters.push({ "skuCode": { "$isNull": true } });
            return this;
        }
        withSkuCodeNotContaining(val: string): this {
            this.filters.push({ "skuCode": { "$notContains": val } });
            return this;
        }

        withSkuCodeStartingWith(val: string): this {
            this.filters.push({ "skuCode": { "$startsWith": val } });
            return this;
        }

        withSkuCodeNotStartingWith(val: string): this {
            this.filters.push({ "skuCode": { "$notStartsWith": val } });
            return this;
        }

        withSkuCodeEndingWith(val: string): this {
            this.filters.push({ "skuCode": { "$endsWith": val } });
            return this;
        }

        withSkuCodeNotEndingWith(val: string): this {
            this.filters.push({ "skuCode": { "$notEndsWith": val } });
            return this;
        }

        withSkuCodeSoundingLike(val: string): this {
            this.filters.push({ "skuCode": { "$soundLike": val } });
            return this;
        }

        withProductNameContaining(val: string): this {
            this.filters.push({ "productName": { "$contains": val } });
            return this;
        }

        withProductNameIs(val: string): this {
            this.filters.push({ "productName": { "$eq": val } });
            return this;
        }

        withProductNameIsNot(val: any): this {
            this.filters.push({ "productName": { "$ne": val } });
            return this;
        }

        withProductNameIn(...vals: any[]): this {
            this.filters.push({ "productName": { "$in": vals } });
            return this;
        }

        withProductNameNotIn(...vals: any[]): this {
            this.filters.push({ "productName": { "$notIn": vals } });
            return this;
        }

        withProductNameGreaterThan(val: any): this {
            this.filters.push({ "productName": { "$gt": val } });
            return this;
        }

        withProductNameGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "productName": { "$gte": val } });
            return this;
        }

        withProductNameLessThan(val: any): this {
            this.filters.push({ "productName": { "$lt": val } });
            return this;
        }

        withProductNameLessThanOrEqualTo(val: any): this {
            this.filters.push({ "productName": { "$lte": val } });
            return this;
        }

        withProductNameBetween(lower: any, upper: any): this {
            this.filters.push({ "productName": { "$between": [lower, upper] } });
            return this;
        }

        withProductNameIsKnown(): this {
            this.filters.push({ "productName": { "$isNull": false } });
            return this;
        }

        withProductNameIsUnknown(): this {
            this.filters.push({ "productName": { "$isNull": true } });
            return this;
        }
        withProductNameNotContaining(val: string): this {
            this.filters.push({ "productName": { "$notContains": val } });
            return this;
        }

        withProductNameStartingWith(val: string): this {
            this.filters.push({ "productName": { "$startsWith": val } });
            return this;
        }

        withProductNameNotStartingWith(val: string): this {
            this.filters.push({ "productName": { "$notStartsWith": val } });
            return this;
        }

        withProductNameEndingWith(val: string): this {
            this.filters.push({ "productName": { "$endsWith": val } });
            return this;
        }

        withProductNameNotEndingWith(val: string): this {
            this.filters.push({ "productName": { "$notEndsWith": val } });
            return this;
        }

        withProductNameSoundingLike(val: string): this {
            this.filters.push({ "productName": { "$soundLike": val } });
            return this;
        }

        withQuantityIs(val: any): this {
            this.filters.push({ "quantity": { "$eq": val } });
            return this;
        }

        withQuantityIsNot(val: any): this {
            this.filters.push({ "quantity": { "$ne": val } });
            return this;
        }

        withQuantityIn(...vals: any[]): this {
            this.filters.push({ "quantity": { "$in": vals } });
            return this;
        }

        withQuantityNotIn(...vals: any[]): this {
            this.filters.push({ "quantity": { "$notIn": vals } });
            return this;
        }

        withQuantityGreaterThan(val: any): this {
            this.filters.push({ "quantity": { "$gt": val } });
            return this;
        }

        withQuantityGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "quantity": { "$gte": val } });
            return this;
        }

        withQuantityLessThan(val: any): this {
            this.filters.push({ "quantity": { "$lt": val } });
            return this;
        }

        withQuantityLessThanOrEqualTo(val: any): this {
            this.filters.push({ "quantity": { "$lte": val } });
            return this;
        }

        withQuantityBetween(lower: any, upper: any): this {
            this.filters.push({ "quantity": { "$between": [lower, upper] } });
            return this;
        }

        withQuantityIsKnown(): this {
            this.filters.push({ "quantity": { "$isNull": false } });
            return this;
        }

        withQuantityIsUnknown(): this {
            this.filters.push({ "quantity": { "$isNull": true } });
            return this;
        }

        withUnitPriceMinorIs(val: any): this {
            this.filters.push({ "unitPriceMinor": { "$eq": val } });
            return this;
        }

        withUnitPriceMinorIsNot(val: any): this {
            this.filters.push({ "unitPriceMinor": { "$ne": val } });
            return this;
        }

        withUnitPriceMinorIn(...vals: any[]): this {
            this.filters.push({ "unitPriceMinor": { "$in": vals } });
            return this;
        }

        withUnitPriceMinorNotIn(...vals: any[]): this {
            this.filters.push({ "unitPriceMinor": { "$notIn": vals } });
            return this;
        }

        withUnitPriceMinorGreaterThan(val: any): this {
            this.filters.push({ "unitPriceMinor": { "$gt": val } });
            return this;
        }

        withUnitPriceMinorGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "unitPriceMinor": { "$gte": val } });
            return this;
        }

        withUnitPriceMinorLessThan(val: any): this {
            this.filters.push({ "unitPriceMinor": { "$lt": val } });
            return this;
        }

        withUnitPriceMinorLessThanOrEqualTo(val: any): this {
            this.filters.push({ "unitPriceMinor": { "$lte": val } });
            return this;
        }

        withUnitPriceMinorBetween(lower: any, upper: any): this {
            this.filters.push({ "unitPriceMinor": { "$between": [lower, upper] } });
            return this;
        }

        withUnitPriceMinorIsKnown(): this {
            this.filters.push({ "unitPriceMinor": { "$isNull": false } });
            return this;
        }

        withUnitPriceMinorIsUnknown(): this {
            this.filters.push({ "unitPriceMinor": { "$isNull": true } });
            return this;
        }

        withLineTotalMinorIs(val: any): this {
            this.filters.push({ "lineTotalMinor": { "$eq": val } });
            return this;
        }

        withLineTotalMinorIsNot(val: any): this {
            this.filters.push({ "lineTotalMinor": { "$ne": val } });
            return this;
        }

        withLineTotalMinorIn(...vals: any[]): this {
            this.filters.push({ "lineTotalMinor": { "$in": vals } });
            return this;
        }

        withLineTotalMinorNotIn(...vals: any[]): this {
            this.filters.push({ "lineTotalMinor": { "$notIn": vals } });
            return this;
        }

        withLineTotalMinorGreaterThan(val: any): this {
            this.filters.push({ "lineTotalMinor": { "$gt": val } });
            return this;
        }

        withLineTotalMinorGreaterThanOrEqualTo(val: any): this {
            this.filters.push({ "lineTotalMinor": { "$gte": val } });
            return this;
        }

        withLineTotalMinorLessThan(val: any): this {
            this.filters.push({ "lineTotalMinor": { "$lt": val } });
            return this;
        }

        withLineTotalMinorLessThanOrEqualTo(val: any): this {
            this.filters.push({ "lineTotalMinor": { "$lte": val } });
            return this;
        }

        withLineTotalMinorBetween(lower: any, upper: any): this {
            this.filters.push({ "lineTotalMinor": { "$between": [lower, upper] } });
            return this;
        }

        withLineTotalMinorIsKnown(): this {
            this.filters.push({ "lineTotalMinor": { "$isNull": false } });
            return this;
        }

        withLineTotalMinorIsUnknown(): this {
            this.filters.push({ "lineTotalMinor": { "$isNull": true } });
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


    orderBySkuCodeAscending(): this {
        this.query.orderBy("skuCode", "asc");
        return this;
    }

    orderBySkuCodeDescending(): this {
        this.query.orderBy("skuCode", "desc");
        return this;
    }

    orderByProductNameAscending(): this {
        this.query.orderBy("productName", "asc");
        return this;
    }

    orderByProductNameDescending(): this {
        this.query.orderBy("productName", "desc");
        return this;
    }

    orderByQuantityAscending(): this {
        this.query.orderBy("quantity", "asc");
        return this;
    }

    orderByQuantityDescending(): this {
        this.query.orderBy("quantity", "desc");
        return this;
    }

    orderByUnitPriceMinorAscending(): this {
        this.query.orderBy("unitPriceMinor", "asc");
        return this;
    }

    orderByUnitPriceMinorDescending(): this {
        this.query.orderBy("unitPriceMinor", "desc");
        return this;
    }

    orderByLineTotalMinorAscending(): this {
        this.query.orderBy("lineTotalMinor", "asc");
        return this;
    }

    orderByLineTotalMinorDescending(): this {
        this.query.orderBy("lineTotalMinor", "desc");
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

    minQuantity(): this {
        return this.minQuantityAs("minOfQuantity");
    }

    minQuantityAs(retName: string): this {
        this.query.aggregate("min", "quantity", retName);
        return this;
    }
    maxQuantity(): this {
        return this.maxQuantityAs("maxOfQuantity");
    }

    maxQuantityAs(retName: string): this {
        this.query.aggregate("max", "quantity", retName);
        return this;
    }
    sumQuantity(): this {
        return this.sumQuantityAs("sumOfQuantity");
    }

    sumQuantityAs(retName: string): this {
        this.query.aggregate("sum", "quantity", retName);
        return this;
    }
    avgQuantity(): this {
        return this.avgQuantityAs("avgOfQuantity");
    }

    avgQuantityAs(retName: string): this {
        this.query.aggregate("avg", "quantity", retName);
        return this;
    }
    standardDeviationQuantity(): this {
        return this.standardDeviationQuantityAs("standardDeviationOfQuantity");
    }

    standardDeviationQuantityAs(retName: string): this {
        this.query.aggregate("stddev", "quantity", retName);
        return this;
    }
    squareRootOfPopulationStandardDeviationQuantity(): this {
        return this.squareRootOfPopulationStandardDeviationQuantityAs("squareRootOfPopulationStandardDeviationOfQuantity");
    }

    squareRootOfPopulationStandardDeviationQuantityAs(retName: string): this {
        this.query.aggregate("stddev_pop", "quantity", retName);
        return this;
    }
    sampleVarianceQuantity(): this {
        return this.sampleVarianceQuantityAs("sampleVarianceOfQuantity");
    }

    sampleVarianceQuantityAs(retName: string): this {
        this.query.aggregate("var_samp", "quantity", retName);
        return this;
    }
    samplePopulationVarianceQuantity(): this {
        return this.samplePopulationVarianceQuantityAs("samplePopulationVarianceOfQuantity");
    }

    samplePopulationVarianceQuantityAs(retName: string): this {
        this.query.aggregate("var_pop", "quantity", retName);
        return this;
    }
    minUnitPriceMinor(): this {
        return this.minUnitPriceMinorAs("minOfUnitPriceMinor");
    }

    minUnitPriceMinorAs(retName: string): this {
        this.query.aggregate("min", "unitPriceMinor", retName);
        return this;
    }
    maxUnitPriceMinor(): this {
        return this.maxUnitPriceMinorAs("maxOfUnitPriceMinor");
    }

    maxUnitPriceMinorAs(retName: string): this {
        this.query.aggregate("max", "unitPriceMinor", retName);
        return this;
    }
    sumUnitPriceMinor(): this {
        return this.sumUnitPriceMinorAs("sumOfUnitPriceMinor");
    }

    sumUnitPriceMinorAs(retName: string): this {
        this.query.aggregate("sum", "unitPriceMinor", retName);
        return this;
    }
    avgUnitPriceMinor(): this {
        return this.avgUnitPriceMinorAs("avgOfUnitPriceMinor");
    }

    avgUnitPriceMinorAs(retName: string): this {
        this.query.aggregate("avg", "unitPriceMinor", retName);
        return this;
    }
    standardDeviationUnitPriceMinor(): this {
        return this.standardDeviationUnitPriceMinorAs("standardDeviationOfUnitPriceMinor");
    }

    standardDeviationUnitPriceMinorAs(retName: string): this {
        this.query.aggregate("stddev", "unitPriceMinor", retName);
        return this;
    }
    squareRootOfPopulationStandardDeviationUnitPriceMinor(): this {
        return this.squareRootOfPopulationStandardDeviationUnitPriceMinorAs("squareRootOfPopulationStandardDeviationOfUnitPriceMinor");
    }

    squareRootOfPopulationStandardDeviationUnitPriceMinorAs(retName: string): this {
        this.query.aggregate("stddev_pop", "unitPriceMinor", retName);
        return this;
    }
    sampleVarianceUnitPriceMinor(): this {
        return this.sampleVarianceUnitPriceMinorAs("sampleVarianceOfUnitPriceMinor");
    }

    sampleVarianceUnitPriceMinorAs(retName: string): this {
        this.query.aggregate("var_samp", "unitPriceMinor", retName);
        return this;
    }
    samplePopulationVarianceUnitPriceMinor(): this {
        return this.samplePopulationVarianceUnitPriceMinorAs("samplePopulationVarianceOfUnitPriceMinor");
    }

    samplePopulationVarianceUnitPriceMinorAs(retName: string): this {
        this.query.aggregate("var_pop", "unitPriceMinor", retName);
        return this;
    }
    minLineTotalMinor(): this {
        return this.minLineTotalMinorAs("minOfLineTotalMinor");
    }

    minLineTotalMinorAs(retName: string): this {
        this.query.aggregate("min", "lineTotalMinor", retName);
        return this;
    }
    maxLineTotalMinor(): this {
        return this.maxLineTotalMinorAs("maxOfLineTotalMinor");
    }

    maxLineTotalMinorAs(retName: string): this {
        this.query.aggregate("max", "lineTotalMinor", retName);
        return this;
    }
    sumLineTotalMinor(): this {
        return this.sumLineTotalMinorAs("sumOfLineTotalMinor");
    }

    sumLineTotalMinorAs(retName: string): this {
        this.query.aggregate("sum", "lineTotalMinor", retName);
        return this;
    }
    avgLineTotalMinor(): this {
        return this.avgLineTotalMinorAs("avgOfLineTotalMinor");
    }

    avgLineTotalMinorAs(retName: string): this {
        this.query.aggregate("avg", "lineTotalMinor", retName);
        return this;
    }
    standardDeviationLineTotalMinor(): this {
        return this.standardDeviationLineTotalMinorAs("standardDeviationOfLineTotalMinor");
    }

    standardDeviationLineTotalMinorAs(retName: string): this {
        this.query.aggregate("stddev", "lineTotalMinor", retName);
        return this;
    }
    squareRootOfPopulationStandardDeviationLineTotalMinor(): this {
        return this.squareRootOfPopulationStandardDeviationLineTotalMinorAs("squareRootOfPopulationStandardDeviationOfLineTotalMinor");
    }

    squareRootOfPopulationStandardDeviationLineTotalMinorAs(retName: string): this {
        this.query.aggregate("stddev_pop", "lineTotalMinor", retName);
        return this;
    }
    sampleVarianceLineTotalMinor(): this {
        return this.sampleVarianceLineTotalMinorAs("sampleVarianceOfLineTotalMinor");
    }

    sampleVarianceLineTotalMinorAs(retName: string): this {
        this.query.aggregate("var_samp", "lineTotalMinor", retName);
        return this;
    }
    samplePopulationVarianceLineTotalMinor(): this {
        return this.samplePopulationVarianceLineTotalMinorAs("samplePopulationVarianceOfLineTotalMinor");
    }

    samplePopulationVarianceLineTotalMinorAs(retName: string): this {
        this.query.aggregate("var_pop", "lineTotalMinor", retName);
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
    groupByCustomerOrder(): this {
        this.query.groupBy("customerOrder");
        return this;
    }

    groupByCustomerOrderAs(retName: string): this {
        this.query.groupBy("customerOrder"); // In TS we don't alias group by yet natively
        return this;
    }
    groupBySkuCode(): this {
        this.query.groupBy("skuCode");
        return this;
    }

    groupBySkuCodeAs(retName: string): this {
        this.query.groupBy("skuCode"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByProductName(): this {
        this.query.groupBy("productName");
        return this;
    }

    groupByProductNameAs(retName: string): this {
        this.query.groupBy("productName"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByQuantity(): this {
        this.query.groupBy("quantity");
        return this;
    }

    groupByQuantityAs(retName: string): this {
        this.query.groupBy("quantity"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByUnitPriceMinor(): this {
        this.query.groupBy("unitPriceMinor");
        return this;
    }

    groupByUnitPriceMinorAs(retName: string): this {
        this.query.groupBy("unitPriceMinor"); // In TS we don't alias group by yet natively
        return this;
    }
    groupByLineTotalMinor(): this {
        this.query.groupBy("lineTotalMinor");
        return this;
    }

    groupByLineTotalMinorAs(retName: string): this {
        this.query.groupBy("lineTotalMinor"); // In TS we don't alias group by yet natively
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
    facetByCustomerOrderAs(
        facetName: string,
        request: { toQuery(): SelectQuery },
        includeAllFacets = true,
    ): this {
        this.query.facetBy(facetName, "customerOrder", request, includeAllFacets,
            { kind: "facet", method: "facetByCustomerOrderAs", relation: "customerOrder", alias: facetName });
        return this;
    }


    private async executeForListInternal(context: UserContext): Promise<SmartList<OrderItem>> {
        this.ensureIntent();
        if (this._pageCountAlias !== undefined) return this.executeCountedListInternal(context);
        if (this.filters.length > 0) {
            this.query.filter({ "$and": this.filters });
        }

        const service = context.requireResource<TeaQLDataService>("dataService");
        const rows = await service.executeQuery(context.prepareQuery(this.query));
        const aggregateOnly = this.query.aggregateItems.length > 0 && this.query.groupByItems.length === 0;
        const data = aggregateOnly ? [] : rows.map((row: unknown) =>
            row instanceof OrderItem
                ? row
                : OrderItem.fromRecord(row as Record<string, unknown>, new EntityRoot()));
        const result = new SmartList<OrderItem>(data);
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
    ): Promise<SmartList<OrderItem>> {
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
            row instanceof OrderItem
                ? row
                : OrderItem.fromRecord(row as Record<string, unknown>, new EntityRoot())));
        data.totalCount = totalCount;
        if (this._pageCountAlias !== undefined) data.aggregations[this._pageCountAlias] = totalCount;
        if (this.query.facets.length > 0) {
            data.facets = await executeRelationFacets(
                service, (query: any) => context.prepareQuery(query), preparedQuery, preparedQuery.facets);
        }
        return data;
    }

    private executeForStreamInternal(context: UserContext, chunkSize: number): AsyncIterable<OrderItem> {
        this.ensureIntent();
        if (this.filters.length > 0) this.query.filter({ "$and": this.filters });
        const service = context.requireResource<TeaQLDataService>("dataService");
        const preparedQuery = context.prepareQuery(this.query);
        // Prepare Context and capture the runtime request before returning a lazy iterator.
        const chunks = service.executeForStream(preparedQuery, chunkSize);
        return (async function* () {
            for await (const chunk of chunks) {
                for (const entity of chunk) {
                    yield entity instanceof OrderItem
                        ? entity
                        : OrderItem.fromRecord(entity as Record<string, unknown>, new EntityRoot());
                }
            }
        })();
    }

    private ensureIntent(): void {
        // Runtime owns validation, Unicode whitespace rules and typed diagnostics.
        new QueryIntent(this._comment, this._purpose);
    }

}

export class ExecutableOrderItemRequest {
    constructor(
        private readonly execute: (context: UserContext) => Promise<SmartList<OrderItem>>,
        private readonly executeRows: (context: UserContext) => Promise<SmartList<Record<string, unknown>>>,
        private readonly stream: (context: UserContext, chunkSize: number) => AsyncIterable<OrderItem>,
        private readonly limitOne: () => void,
        private readonly addComment: (comment: string) => void,
        private readonly ensureIntent: () => void,
    ) {}

    comment(c: string): this {
        this.addComment(c);
        return this;
    }

    newEntity(context: UserContext): OrderItem {
        this.ensureIntent();
        return new OrderItem();
    }

    executeForList(context: UserContext): Promise<SmartList<OrderItem>> {
        this.ensureIntent();
        return this.execute(context);
    }

    executeForRows(context: UserContext): Promise<SmartList<Record<string, unknown>>> {
        this.ensureIntent();
        return this.executeRows(context);
    }

    executeForStream(context: UserContext, chunkSize = 1000): AsyncIterable<OrderItem> {
        this.ensureIntent();
        return this.stream(context, chunkSize);
    }

    async executeForOne(context: UserContext): Promise<OrderItem | undefined> {
        this.limitOne();
        return (await this.executeForList(context))[0];
    }
}