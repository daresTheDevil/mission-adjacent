package sample

import "os"

// Cleanup suppresses errcheck and says why.
func Cleanup(path string) {
	os.Remove(path) //nolint:errcheck // best effort, a leftover temp file is harmless
}
