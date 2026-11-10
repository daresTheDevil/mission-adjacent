package sample

// Clamp names the result.
func Clamp(n int) int {
	result := n
	if result < 0 {
		result = 0
	}
	return result
}
