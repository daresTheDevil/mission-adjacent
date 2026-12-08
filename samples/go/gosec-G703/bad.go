package sample

import (
	"net/http"
	"os"
	"path/filepath"
)

// Read joins the request's name onto the folder. ../ climbs out of it.
func Read(r *http.Request) ([]byte, error) {
	return os.ReadFile(filepath.Join("/srv/files", r.URL.Query().Get("name")))
}
