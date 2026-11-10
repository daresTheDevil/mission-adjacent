package sample

// Forever calls itself on every path.
func Forever(n int) int {
	return Forever(n + 1)
}
