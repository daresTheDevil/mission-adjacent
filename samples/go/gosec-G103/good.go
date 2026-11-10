package sample

import "math"

// Bits asks math for them.
func Bits(f float64) uint64 {
	return math.Float64bits(f)
}
