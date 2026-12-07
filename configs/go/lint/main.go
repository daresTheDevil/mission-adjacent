// Copyright (c) 2026 David Kay
// SPDX-License-Identifier: MIT
// https://github.com/daresTheDevil/mission-adjacent/blob/main/LICENSE
// Building this makes a GPL-3.0 golangci-lint binary. Don't give it to anyone.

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

// rulesSum is the sha256 of the ruleguard files this was released with.
// build-release.sh fills it in. golangci-lint's cache never reads those files,
// so their hash has to be in the binary for a rules change to miss the cache.
const rulesSum = "unreleased"

func main() {
	// "(devel)" makes golangci-lint salt its cache with a hash of this binary,
	// so a changed analyzer or rulesSum never gets old results.
	info := commands.BuildInfo{GoVersion: runtime.Version(), Version: "(devel)", Commit: "rules " + rulesSum, Date: "(unknown)"}
	if err := commands.Execute(info); err != nil {
		_, _ = fmt.Fprintf(os.Stderr, "The command is terminated due to an error: %v\n", err)
		os.Exit(exitcodes.Failure)
	}
}
