package sample

var counter int

// Next bumps a package-level counter.
func Next() int {
	counter++
	return counter
}
