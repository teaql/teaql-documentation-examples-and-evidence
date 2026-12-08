package main

import (
	stdcontext "context"
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"time"

	_ "github.com/teaql/teaql-golang/telemetry/standard"
	lib "school-management-service-core-workspace/lib"
)

func main() {
	database := flag.String("database", "", "fresh SQLite file")
	resultFile := flag.String("result", "", "result JSON")
	flag.Parse()
	if *database == "" || *resultFile == "" {
		panic("database and result paths are required")
	}
	if err := os.Setenv("SCHOOL_MANAGEMENT_SERVICE_CORE_DATABASE_URL", *database); err != nil {
		panic(err)
	}
	context, err := lib.ServiceRuntimeFromEnv()
	if err != nil {
		panic(err)
	}
	if err := lib.EnsureSchema(context); err != nil {
		panic(err)
	}
	if err := lib.EnsureSchema(context); err != nil {
		panic(err)
	}
	names := []string{}
	for i := 0; i < 2; i++ {
		rows, err := lib.Q.PlatformsMinimal().SelectName().WithIdIs(1).Limit(1).
			Comment("Read the seeded school platform").
			Purpose("Verify the platform is ready for this application").ExecuteForList(context)
		if err != nil {
			panic(err)
		}
		if rows.Len() != 1 {
			panic("exactly one platform is required")
		}
		name, present := lib.E.Platform(rows.Data[0]).Name().Eval()
		id, idPresent := lib.E.Platform(rows.Data[0]).Id().Eval()
		if !present || !idPresent || id != 1 || name != "Campus Learning Platform" {
			panic("wrong persisted platform")
		}
		names = append(names, name)
	}
	cleanup, cancel := stdcontext.WithTimeout(stdcontext.Background(), 15*time.Second)
	defer cancel()
	telemetry := context.RuntimeTelemetry()
	flushError := telemetry.Flush(cleanup)
	shutdownError := telemetry.Shutdown(cleanup)
	result := map[string]any{"status": "PASS", "platform_reads": len(names),
		"platform_name": names[0], "telemetry": fmt.Sprintf("%T", telemetry),
		"flush_failed": flushError != nil, "shutdown_failed": shutdownError != nil}
	data, err := json.MarshalIndent(result, "", "  ")
	if err != nil {
		panic(err)
	}
	if err := os.WriteFile(*resultFile, append(data, '\n'), 0600); err != nil {
		panic(err)
	}
	fmt.Println(string(data))
}
