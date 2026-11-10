package sample

import "strings"

// Shout throws away the upper-cased string.
func Shout(s string) string {
	strings.ToUpper(s)
	return s
}
