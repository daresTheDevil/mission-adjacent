package sample

import (
	"net/http"
	"net/url"
)

// Back redirects to a page on this site. The request only names which one.
func Back(w http.ResponseWriter, r *http.Request) {
	http.Redirect(w, r, "/pages/"+url.PathEscape(r.URL.Query().Get("next")), http.StatusFound)
}
