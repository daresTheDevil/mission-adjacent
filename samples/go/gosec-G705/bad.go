package sample

import (
	"fmt"
	"net/http"
)

// Greet writes the request's name into the page as HTML.
func Greet(w http.ResponseWriter, r *http.Request) error {
	// codeql[go/reflected-xss] vulnerable on purpose, gosec has to flag it
	_, err := fmt.Fprintf(w, "<p>Hello, %s</p>", r.URL.Query().Get("name"))
	return err
}
