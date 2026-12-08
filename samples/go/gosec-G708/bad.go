package sample

import (
	"net/http"
	"strings"
	"text/template"
)

// Subject parses the request's text as a template, with the request as its
// data. {{.Header}} in it prints every header, cookies included.
func Subject(r *http.Request) (string, error) {
	tmpl, err := template.New("subject").Parse(r.FormValue("subject"))
	if err != nil {
		return "", err
	}
	var out strings.Builder
	err = tmpl.Execute(&out, r)
	return out.String(), err
}
