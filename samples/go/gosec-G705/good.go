package sample

import (
	"fmt"
	"html"
	"net/http"
)

// Greet escapes the name before it goes into the page.
func Greet(w http.ResponseWriter, r *http.Request) error {
	_, err := fmt.Fprintf(w, "<p>Hello, %s</p>", html.EscapeString(r.URL.Query().Get("name")))
	return err
}
