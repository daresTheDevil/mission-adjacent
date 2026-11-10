package sample

// Past reads one past the end.
func Past() int {
	s := []int{0, 0, 0}
	return s[3]
}
