import assert from "node:assert/strict";
import { UserContext } from "teaql-ts";
import { SQLiteTeaQLClient } from "teaql-ts/sql/sqlite";
import { GENERATED_RUNTIME_MODULE } from "./runtime-module";
import { Q } from "./generated/Q";

async function main(): Promise<void> {
  const phase = process.argv[2];
  assert(["bootstrap", "create", "read"].includes(phase));
  assert(process.env.SCHOOL_DATABASE);
  const dataService = new SQLiteTeaQLClient(process.env.SCHOOL_DATABASE, {});
  dataService.install(GENERATED_RUNTIME_MODULE);
  const context = new UserContext().insertResource("dataService", dataService);
  await context.ensureSchema();

  if (phase === "create") {
    const school = Q.schools().comment("Initialize Riverside Primary School")
      .purpose("Verify School persistence").newEntity(context);
    school.updatePlatform(1);
    school.updateSchoolTypeToPrimary();
    school.updateName("Riverside Primary School");
    school.updateAddress("12 River Road, Springfield");
    school.updateEstablishedDate("1995-09-01");
    school.updateStudentCapacity(800);
    school.updateActive(true);
    await school.auditAs("Create the documented School fixture").save(context);
  }

  const rows = await Q.schoolsWithMinimalFields().selectName()
    .withNameIs("Riverside Primary School").orderByIdAscending().limit(2)
    .comment("Read the persisted School fixture").purpose("Verify School persistence")
    .executeForList(context);
  assert.equal(rows.length, phase === "bootstrap" ? 0 : 1);
  console.log(`SCHOOL_OK phase=${phase}`);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
