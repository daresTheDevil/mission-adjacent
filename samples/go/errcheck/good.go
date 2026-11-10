package sample

import "os"

// Cleanup returns the error from os.Remove.
func Cleanup(path string) error {
	return os.Remove(path)
}
