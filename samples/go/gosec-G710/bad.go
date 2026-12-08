package sample

import "net/http"

// Back redirects to whatever the request says, another site included.
func Back(w http.ResponseWriter, r *http.Request) {
	// codeql[go/unvalidated-url-redirection] vulnerable on purpose, gosec has to flag it
	http.Redirect(w, r, r.URL.Query().Get("next"), http.StatusFound)
}
