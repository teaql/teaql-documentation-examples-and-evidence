model input: /Users/Philip/githome/teaql-io-site/artifacts/order/2026-10-27/model.xml
using https://api.teaql.io/latest/generate
<!-- ephemeral -->

# TeaQL TypeScript Runtime Customization

The application composition root owns the provider, request policy, tenant and App audit sink.
Never deserialize those resources from request or federation JSON. The following code is the
executable baseline; import generated Request/Model types from the generated workspace.

```typescript
import { UserContext } from "@teaql/teaql";
import { TeaQLDataService } from "@teaql/teaql/sql/core";

export interface AppAuditEvent { readonly [key: string]: unknown }
export type AppAuditSink = (event: AppAuditEvent) => void | Promise<void>;
export interface RequestPolicy {
  readonly authorize: (operation: string, entity: string) => boolean;
}

export interface RuntimeDataService extends TeaQLDataService {
  setAuditSink(sink: AppAuditSink): this;
}

export interface RuntimeComposition {
  readonly dataService: RuntimeDataService;
  readonly requestPolicy: RequestPolicy;
  readonly appAuditSink: AppAuditSink;
  readonly trustedTenant: string;
}

export function requestContext(composition: RuntimeComposition): UserContext {
  if (!composition.trustedTenant.trim()) {
    throw new Error("A trusted tenant is required");
  }
  composition.dataService.setAuditSink(composition.appAuditSink);
  return new UserContext()
    .insertResource("dataService", composition.dataService)
    .insertResource("requestPolicy", composition.requestPolicy)
    .insertResource("appAuditSink", composition.appAuditSink)
    .insertResource("trustedTenant", composition.trustedTenant);
}

export async function readiness(context: UserContext): Promise<void> {
  context.requireResource<RequestPolicy>("requestPolicy");
  context.requireResource<AppAuditSink>("appAuditSink");
  if (!context.requireResource<string>("trustedTenant").trim()) {
    throw new Error("A trusted tenant is required");
  }
  await context.ensureSchema();
}

const GOVERNANCE_KEYS = new Set([
  "tenant", "trustedTenant", "provider", "dataService", "requestPolicy",
  "auditSink", "appAuditSink", "hardLimit", "continuousPage",
]);

export function rejectGovernanceOverride(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(rejectGovernanceOverride);
    return;
  }
  if (value === null || typeof value !== "object") return;
  for (const [key, nested] of Object.entries(value as { [key: string]: unknown })) {
    if (GOVERNANCE_KEYS.has(key)) {
      throw new Error(`Untrusted governance override: ${key}`);
    }
    rejectGovernanceOverride(nested);
  }
}
```

Generated query and mutation code receives only this trusted `UserContext`. Keep `.comment(...)`,
`.purpose(...)`, and mutation `.auditAs(...)` non-empty. Readiness must reach the real provider;
an HTTP-only health response is not sufficient. Browser/federation payloads may contain allow-listed
business query fields, but never the resources rejected above.

## Runtime telemetry

Observability is optional and application-owned. Construct
`OpenTelemetryRuntimeTelemetry` from `teaql-ts/telemetry/opentelemetry` with the
application's tracer, meter, logger and lifecycle delegates, then call
`dataService.setRuntimeTelemetry(telemetry)` (and the same method on a TFP
client when used). Keep the no-op default when absent. The application owns
bounded processors, OTLP exporters, `flush()` and `shutdown()`; exporter failure
must never change business results. Telemetry setup does not call
`ensureSchema()`.
TeaQL derives `teaql.error.category` from the native error type. Sampling never
controls or replaces App Audit Sink delivery. Do not generate a Collector,
additional exporters, auto-discovery, or a telemetry configuration DSL.

---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact TYPESCRIPT generated and
runtime APIs. Discover APIs through the generated application AGENTS.md and progressive
model-aware Assist. Do not inspect generated domain-library source.

- Do not create plurals by appending `s` or `es`; use the centralized generated plural.
- Human and non-human entities use different generated predicate vocabularies. Preserve
  forms such as “who are active” and “whose email is”; never infer them from English.
- Configure filters, projection, paging, and other query options before `purpose(...)`.
  Comment may appear anywhere in the chain. Purpose enters the executable stage; execution
  requires both values, but comment does not have to immediately precede purpose.
- Every execute/list/stream and every save accepts exactly one context argument:
  `UserContext`. Name that argument `context`, never `runtime`; data services and global
  policy are injected when the context is built. Reserve `runtime` for process-level
  runtime ownership, provider/pool setup, and module assembly.
- Tenant, merchant, identity, permissions, request policy, purpose policy, hard limit,
  and continuous-page cursor policy come only from trusted context, never dynamic JSON or TFP.
- If the required operation is absent after current entity/action and required field
  Assist, stop that path and report MISSING_ASSIST. Do not guess an API or search the
  generated library as a fallback.
- Create each application-owned source file once. After its first compile attempt,
  repair only the smallest block identified by the exact compiler or test diagnostic.
  Preserve unrelated code; do not rewrite the complete file as an error-recovery loop.
- Before a repair that would replace more than 25% of an existing application file,
  stop and report LARGE_REWRITE_REQUEST with the file, exact diagnostic, reason, and
  estimated scope. Initial creation and model-driven regeneration are not repairs.

Capability: `runtime-custom`.

- Keep trusted dependencies and global runtime policy in UserContext initialization.
  Custom providers, policy hooks, and audit sinks must not add execute/save arguments.
- Preserve immutable row audit events and a separate customizable App Audit Sink.
  Include health, integration, and negative governance tests for every customization.


## Standard OpenTelemetry module

Use the optional standard module supplied by the selected TeaQL runtime. Match
its version to the runtime dependency selected by the model and workspace;
keep local source or internal Registry overrides during development. Do not
upgrade to an unrelated public release just to enable telemetry. A runtime
without this module reports `module_unavailable`; package installation alone
does not enable export.

On a supported backend, configure these trusted process variables before startup, never
through a query, JSON or TFP payload:

```bash
export TEAQL_TELEMETRY_ENABLED=true
export TEAQL_TELEMETRY_SERVICE_NAME=payment-service
export TEAQL_TELEMETRY_OTLP_ENDPOINT=http://localhost:4318
```

Without enablement, startup reports `disabled` and all three activation variables;
no SDK export resources are created. Enabled startup reports safe effective
settings, full recording and masking. Invalid settings produce a fixed safe
diagnostic, not a claim of successful export. Never print credentials or raw
configuration values.

The module automatically records supported Q, graph mutation and physical SQL
operations as traces, logs and metrics. SQL is expanded with masked parameters;
plaintext debugging never authorizes plaintext telemetry export. Full recording
does not promise lossless delivery when bounded queues or exporters fail.
Do not add per-method spans or replace the customer's global SDK providers.

Keep schema reconciliation explicit. Run the generated ensure-schema and seed
flow through the same configured runtime to observe startup settings and audited,
idempotent seeding. Telemetry setup must not run ensure-schema implicitly.
Flush and shut down the owned pipeline at application shutdown, not per query.
Exporter failures do not change business results; durable business audit remains
an independent path.


### TypeScript Node assembly

The standard module is Node-only. Install the optional `@opentelemetry/*` peer
dependencies declared by the selected `@teaql/teaql` package, preserving their
declared ranges and the exact `@opentelemetry/otlp-transformer` pin. The generated
`teaql-ts` alias points to that package. Node SQL clients lazily assemble
`telemetry/standard-node` from the trusted environment; no application SDK setup
or per-query instrumentation is required.

Do not enable this Node exporter in browser SQLite or Expo. Keep collector
credentials and process variables on the Node backend; this is not a browser
telemetry module.
