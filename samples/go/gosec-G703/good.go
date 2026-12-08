package sample

import (
	"errors"
	"net/http"
	"os"
)

// Read opens the folder as a root, so a name with ../ can't leave it.
func Read(r *http.Request) (data []byte, err error) {
	root, err := os.OpenRoot("/srv/files")
	if err != nil {
		return nil, err
	}
	defer func() {
		err = errors.Join(err, root.Close())
	}()
	return root.ReadFile(r.URL.Query().Get("name"))
}
