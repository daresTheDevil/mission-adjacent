package sample

import "os"

// Exists hides the error it checked.
func Exists(path string) error {
	_, err := os.Stat(path)
	if err != nil {
		return nil
	}
	return nil
}
