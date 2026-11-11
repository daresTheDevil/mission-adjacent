// mission-adjacent golangci-lint
// golangci-lint's own main plus the analyzers next to it. The installer copies
// this folder to mission-adjacent/_lint/. The go command skips _ folders in
// ./..., so it isn't built with the repo and go mod tidy never reads its
// imports. go run builds it against golangci-lint.mod.
package main

import (
	"fmt"
	"os"
	"runtime"

	"github.com/golangci/golangci-lint/v2/pkg/commands"
	"github.com/golangci/golangci-lint/v2/pkg/exitcodes"
)

func main() {
	// "(devel)" makes golangci-lint salt its cache with a hash of this binary,
	// so a changed analyzer never gets old results.
	info := commands.BuildInfo{GoVersion: runtime.Version(), Version: "(devel)", Commit: "?", Date: "(unknown)"}
	if err := commands.Execute(info); err != nil {
		_, _ = fmt.Fprintf(os.Stderr, "The command is terminated due to an error: %v\n", err)
		os.Exit(exitcodes.Failure)
	}
}
