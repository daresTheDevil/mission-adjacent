package sample

import "os"

// Cleanup drops the error from os.Remove.
func Cleanup(path string) {
	os.Remove(path)
}
