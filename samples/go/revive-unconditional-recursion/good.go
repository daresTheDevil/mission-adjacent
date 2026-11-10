package sample

// Countdown stops at zero.
func Countdown(n int) int {
	if n <= 0 {
		return 0
	}
	return Countdown(n - 1)
}
