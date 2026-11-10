package sample

func helper() int {
	return 1
}

// Answer doesn't call helper, so nothing does.
func Answer() int {
	return 2
}
