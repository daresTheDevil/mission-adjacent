package sample

// Fact loops, so its stack use is fixed.
func Fact(n int) int {
	result := 1
	for i := n; i > 1; i-- {
		result *= i
	}
	return result
}
