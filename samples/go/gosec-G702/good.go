package sample

import (
	"context"
	"net/http"
	"os/exec"
)

// Ping runs a fixed command. The request only picks which one.
// ctx comes from the caller: G702 counts r.Context() as tainted and fires on it
// even when every argument is fixed.
func Ping(ctx context.Context, r *http.Request) ([]byte, error) {
	host := "db.internal"
	if r.URL.Query().Get("target") == "cache" {
		host = "cache.internal"
	}
	return exec.CommandContext(ctx, "ping", "-c", "1", host).Output()
}
