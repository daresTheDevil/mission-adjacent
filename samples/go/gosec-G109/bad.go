package sample

import "strconv"

// Parse narrows an int from Atoi.
func Parse(s string) (int32, error) {
	n, err := strconv.Atoi(s)
	if err != nil {
		return 0, err
	}
	return int32(n), nil
}
