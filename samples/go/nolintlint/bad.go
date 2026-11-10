package sample

import "os"

// Cleanup suppresses errcheck and says nothing about why.
func Cleanup(path string) {
	os.Remove(path) //nolint:errcheck
}
