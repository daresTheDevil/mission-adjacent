package sample

import (
	"fmt"
	"net/http"
)

// Greet writes the request's name into the page as HTML.
func Greet(w http.ResponseWriter, r *http.Request) error {
	_, err := fmt.Fprintf(w, "<p>Hello, %s</p>", r.URL.Query().Get("name"))
	return err
}
