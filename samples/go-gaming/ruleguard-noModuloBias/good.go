package sample

import (
	"crypto/rand"
	"math/big"
)

const sides = 6

// Roll draws from the OS CSPRNG, without bias.
func Roll() (int64, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(sides))
	if err != nil {
		return 0, err
	}
	return n.Int64() + 1, nil
}
