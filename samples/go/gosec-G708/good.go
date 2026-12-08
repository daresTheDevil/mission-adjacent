package sample

import (
	"net/http"
	"strings"
	"text/template"
)

// Subject parses a fixed template. The request's name is only data.
func Subject(r *http.Request) (string, error) {
	tmpl, err := template.New("subject").Parse("Welcome, {{.}}")
	if err != nil {
		return "", err
	}
	var out strings.Builder
	err = tmpl.Execute(&out, r.FormValue("name"))
	return out.String(), err
}
