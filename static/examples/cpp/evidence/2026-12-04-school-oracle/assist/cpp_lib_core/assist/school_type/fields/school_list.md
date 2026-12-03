# Field Assist: school_type.school_list

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model relation evaluation: `evalSchoolList()`; query view handle: `schoolListHandle()`.
- Reverse relation: `schoolList()` returns SmartList<School>&; query `selectSchoolList()`, `selectSchoolListWith(SchoolRequest<P>)`, `withSchoolList(SchoolRequest<P>)`; expression `getSchoolList()`.

Presence: `haveSchools()`, `haveNoSchools()`. Matching: `withSchoolListMatching(child)`, `withoutSchoolListMatching(child)`.

Count: `countSchools()`, `countSchoolsAs(alias)`, `countSchoolsWith(alias, child)`. Statistics/details: `statsFromSchools(child)`, `statsFromSchoolsAs(alias, child)`, `groupBySchoolsWithDetails(child)`.

Field statistic: `minEstablishedDateOfSchools()`, `minEstablishedDateOfSchoolsAs(alias, child)`.

Field statistic: `maxEstablishedDateOfSchools()`, `maxEstablishedDateOfSchoolsAs(alias, child)`.

Field statistic: `sumStudentCapacityOfSchools()`, `sumStudentCapacityOfSchoolsAs(alias, child)`.

Field statistic: `minStudentCapacityOfSchools()`, `minStudentCapacityOfSchoolsAs(alias, child)`.

Field statistic: `maxStudentCapacityOfSchools()`, `maxStudentCapacityOfSchoolsAs(alias, child)`.

Field statistic: `avgStudentCapacityOfSchools()`, `avgStudentCapacityOfSchoolsAs(alias, child)`.

Field statistic: `standardDeviationStudentCapacityOfSchools()`, `standardDeviationStudentCapacityOfSchoolsAs(alias, child)`.

Field statistic: `squareRootOfPopulationStandardDeviationStudentCapacityOfSchools()`, `squareRootOfPopulationStandardDeviationStudentCapacityOfSchoolsAs(alias, child)`.

Field statistic: `sampleVarianceStudentCapacityOfSchools()`, `sampleVarianceStudentCapacityOfSchoolsAs(alias, child)`.

Field statistic: `samplePopulationVarianceStudentCapacityOfSchools()`, `samplePopulationVarianceStudentCapacityOfSchoolsAs(alias, child)`.

Field statistic: `minCreateTimeOfSchools()`, `minCreateTimeOfSchoolsAs(alias, child)`.

Field statistic: `maxCreateTimeOfSchools()`, `maxCreateTimeOfSchoolsAs(alias, child)`.

Field statistic: `minUpdateTimeOfSchools()`, `minUpdateTimeOfSchoolsAs(alias, child)`.

Field statistic: `maxUpdateTimeOfSchools()`, `maxUpdateTimeOfSchoolsAs(alias, child)`.

[Model/action index](../../../ASSIST.md)
