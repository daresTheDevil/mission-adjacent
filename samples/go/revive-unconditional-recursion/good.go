package sample

// Countdown stops at zero. A guarded call to itself would pass revive, but
// strict's norecursion flags any self call, so this one loops.
func Countdown(n int) int {
	left := n
	for left > 0 {
		left--
	}
	return left
}
