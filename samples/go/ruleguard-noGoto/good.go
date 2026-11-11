package sample

// Find loops, and the bound is the slice.
func Find(xs []int, want int) int {
	for i, x := range xs {
		if x == want {
			return i
		}
	}
	return -1
}
