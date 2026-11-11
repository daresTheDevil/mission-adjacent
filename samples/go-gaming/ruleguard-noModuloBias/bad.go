package sample

import (
	"crypto/rand"
	"encoding/binary"
)

const sides = 6

// Roll takes strong bits and then biases them with %.
func Roll() uint64 {
	var b [8]byte
	_, _ = rand.Read(b[:])
	return binary.BigEndian.Uint64(b[:])%sides + 1
}
