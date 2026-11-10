package sample

// Clamp reuses its parameter for the result.
func Clamp(n int) int {
	if n < 0 {
		n = 0
	}
	return n
}
