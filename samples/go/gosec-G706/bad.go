package sample

import (
	"log"
	"net/http"
)

// LogLogin logs the user name as sent. A newline in it forges a log line.
func LogLogin(r *http.Request) {
	log.Printf("login for %s", r.FormValue("user"))
}
