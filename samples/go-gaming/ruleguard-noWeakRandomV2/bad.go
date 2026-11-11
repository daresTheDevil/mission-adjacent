package sample

import "math/rand/v2"

const sides = 6

// Roll seeds ChaCha8 itself, so anyone with the seed knows every roll.
func Roll(seed [32]byte) uint64 {
	return rand.NewChaCha8(seed).Uint64()%sides + 1
}
