package sample

import (
	"html/template"
	"net/http"
)

// Render parses a fixed template. The request's text is only data.
func Render(w http.ResponseWriter, r *http.Request) error {
	tmpl, err := template.New("page").Parse("<p>{{.}}</p>")
	if err != nil {
		return err
	}
	return tmpl.Execute(w, r.FormValue("layout"))
}
