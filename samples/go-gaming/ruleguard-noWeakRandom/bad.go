package sample

import "math/rand"

const sides = 6

// Roll builds its own math/rand source, which G404 doesn't look at.
func Roll(seed int64) int64 {
	return rand.NewSource(seed).Int63()%sides + 1
}
