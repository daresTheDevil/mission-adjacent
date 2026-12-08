package sample

import "net/http"

// Fetch gets whatever URL the request names, internal ones included.
func Fetch(r *http.Request) (*http.Response, error) {
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, r.URL.Query().Get("url"), nil)
	if err != nil {
		return nil, err
	}
	return http.DefaultClient.Do(req)
}
