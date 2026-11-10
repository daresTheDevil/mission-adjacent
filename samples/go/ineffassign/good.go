package sample

import "os"

// BothExist checks each error before the next call.
func BothExist(a, b string) error {
	if _, err := os.Stat(a); err != nil {
		return err
	}
	_, err := os.Stat(b)
	return err
}
