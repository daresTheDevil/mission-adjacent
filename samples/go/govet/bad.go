package sample

import "fmt"

// Report passes a string where the format wants a number.
func Report(name string) string {
	return fmt.Sprintf("%d items", name)
}
