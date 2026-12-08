package sample

import (
	"context"
	"net/http"
	"os/exec"
)

// Ping runs a fixed command. The request only picks which one.
func Ping(ctx context.Context, r *http.Request) ([]byte, error) {
	host := "db.internal"
	if r.URL.Query().Get("target") == "cache" {
		host = "cache.internal"
	}
	return exec.CommandContext(ctx, "ping", "-c", "1", host).Output()
}
