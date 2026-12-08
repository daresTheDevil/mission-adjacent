package sample

import (
	"net/http"
	"os/exec"
)

// Ping hands the request's host to a shell.
func Ping(r *http.Request) ([]byte, error) {
	host := r.URL.Query().Get("host")
	return exec.CommandContext(r.Context(), "sh", "-c", "ping -c 1 "+host).Output()
}
