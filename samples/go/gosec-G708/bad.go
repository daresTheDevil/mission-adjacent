package sample

import (
	"net/http"
	"text/template"
)

// Render parses the request's text as a template, so it can call what the template can.
func Render(w http.ResponseWriter, r *http.Request) error {
	tmpl, err := template.New("page").Parse(r.FormValue("layout"))
	if err != nil {
		return err
	}
	return tmpl.Execute(w, nil)
}
