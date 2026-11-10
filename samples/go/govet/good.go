package sample

import "fmt"

// Report passes what the format asks for.
func Report(count int) string {
	return fmt.Sprintf("%d items", count)
}
