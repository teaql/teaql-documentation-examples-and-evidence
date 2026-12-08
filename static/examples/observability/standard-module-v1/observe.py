"""Real generated School startup and Q/E, with optional standard telemetry."""
import argparse
import asyncio
import json
import sys
from pathlib import Path

from E import E
from Q import Q
from runtime_module import GENERATED_RUNTIME_MODULE
from teaql.provider.sqlite import create_sqlite_service
from teaql.runtime import UserContext


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


class AuditCounter:
    def __init__(self):
        self.count = 0

    async def on_safe_event(self, context, event):
        self.count += 1


async def observe(database, result_file):
    context = UserContext.new().install(GENERATED_RUNTIME_MODULE)
    service = create_sqlite_service(str(database))
    audit = AuditCounter()
    context.insert_resource("dataService", service).with_app_audit_event_sink(audit)
    context.disable_sql_log()
    telemetry = context.runtime_telemetry()
    try:
        await context.ensure_schema()
        first_seed_audits = audit.count
        require(first_seed_audits > 0, "Fresh startup must commit its modeled seed")
        await context.ensure_schema()
        require(audit.count == first_seed_audits, "Repeated readiness must not duplicate seed writes")

        names = []
        for _ in range(2):
            rows = await (
                Q.platforms_minimal()
                .select_name()
                .with_id_is(1)
                .limit(1)
                .comment("Read the seeded school platform")
                .purpose("Verify the platform is ready for this application")
                .execute_for_list(context)
            )
            require(len(rows) == 1, "One seeded platform must be visible")
            require(E.platform(rows[0]).id().eval() == 1, "Unexpected platform identity")
            names.append(E.platform(rows[0]).name().eval())
        require(names == ["Campus Learning Platform"] * 2, "Wrong persisted platform")
        require(not context.sql_logs(), "Ordinary SQL retention must stay disabled")
        await asyncio.to_thread(telemetry.flush)
        result = {
            "status": "PASS",
            "platform_reads": len(names),
            "platform_name": names[0],
            "first_seed_audits": first_seed_audits,
            "repeat_seed_audits": audit.count - first_seed_audits,
            "ordinary_sql_logs": len(context.sql_logs()),
            "telemetry": type(telemetry).__name__,
            "sdk_loaded": any(name.startswith("opentelemetry.sdk") for name in sys.modules),
        }
    finally:
        await service.close()
        await asyncio.to_thread(telemetry.shutdown)
    if hasattr(telemetry, "health"):
        result["export_health"] = telemetry.health()
    result_file.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, sort_keys=True))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--database", type=Path, required=True)
    parser.add_argument("--result", type=Path, required=True)
    options = parser.parse_args()
    asyncio.run(observe(options.database, options.result))
