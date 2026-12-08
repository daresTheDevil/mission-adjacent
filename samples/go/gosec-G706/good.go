package sample

import (
	"log"
	"net/http"
	"strconv"
)

// LogLogin quotes the user name, so a newline shows up as \n.
func LogLogin(r *http.Request) {
	log.Printf("login for %s", strconv.Quote(r.FormValue("user")))
}
