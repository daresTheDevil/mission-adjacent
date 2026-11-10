package sample

import "os"

// Exists returns the error it checked.
func Exists(path string) error {
	_, err := os.Stat(path)
	if err != nil {
		return err
	}
	return nil
}
