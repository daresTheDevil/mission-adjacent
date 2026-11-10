package sample

func helper() int {
	return 1
}

// Answer calls helper.
func Answer() int {
	return helper() + 1
}
