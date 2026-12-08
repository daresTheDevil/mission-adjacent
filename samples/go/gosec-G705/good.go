package sample

import (
	"html/template"
	"net/http"
)

// Greet lets html/template escape the name for where it lands in the page.
func Greet(w http.ResponseWriter, r *http.Request) error {
	tmpl, err := template.New("greet").Parse("<p>Hello, {{.}}</p>")
	if err != nil {
		return err
	}
	return tmpl.Execute(w, r.URL.Query().Get("name"))
}
