package sample

// Find jumps back to the top by hand.
func Find(xs []int, want int) int {
	i := 0
top:
	if i < len(xs) {
		if xs[i] == want {
			return i
		}
		i++
		goto top
	}
	return -1
}
