package sample

import "net/http"

// Status closes the body.
func Status(url string) (code int, err error) {
	resp, err := http.Get(url)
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
