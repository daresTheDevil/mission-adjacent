package sample

import "os"

// BothExist drops the first error by overwriting it.
func BothExist(a, b string) error {
	_, err := os.Stat(a)
	_, err = os.Stat(b)
	return err
}
