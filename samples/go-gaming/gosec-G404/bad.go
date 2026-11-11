package sample

import "math/rand/v2"

const sides = 6

// Roll draws from math/rand, which makes no promise of unpredictability.
func Roll() int {
	return rand.IntN(sides) + 1
}
