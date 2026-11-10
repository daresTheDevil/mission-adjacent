package sample

import (
	"errors"
	"math"
)

// Narrow refuses what doesn't fit.
func Narrow(x int64) (int32, error) {
	if x < math.MinInt32 || x > math.MaxInt32 {
		return 0, errors.New("out of range for int32")
	}
	return int32(x), nil
}
