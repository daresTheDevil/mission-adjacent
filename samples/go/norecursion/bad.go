package sample

// Fact has a base case, so revive passes it. Its stack depth is whatever n is.
func Fact(n int) int {
	if n <= 1 {
		return 1
	}
	return n * Fact(n-1)
}
