package sample

import "net/http"

// Fetch gets one of two fixed URLs. The request only picks which.
func Fetch(r *http.Request) (code int, err error) {
	url := "https://status.example.com/short"
	if r.URL.Query().Get("detail") == "full" {
		url = "https://status.example.com/full"
	}
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, url, nil)
	if err != nil {
		return 0, err
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return 0, err
	}
	defer func() {
		if closeErr := resp.Body.Close(); err == nil {
			err = closeErr
		}
	}()
	return resp.StatusCode, nil
}
