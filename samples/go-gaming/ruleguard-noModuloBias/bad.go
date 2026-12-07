package sample

import (
	"crypto/rand"
	"encoding/binary"
	"math/bits"
)

// Deal takes strong bits and then biases them with %. The first cards come up
// more often unless len(deck) divides 2^32.
func Deal(deck []string) string {
	var b [4]byte
	_, _ = rand.Read(b[:])
	return deck[int(binary.BigEndian.Uint32(b[:]))%len(deck)]
}

// Scale is multiply-shift without rejection. Same bias as %.
func Scale(n uint32) uint32 {
	var b [4]byte
	_, _ = rand.Read(b[:])
	return uint32((uint64(binary.BigEndian.Uint32(b[:])) * uint64(n)) >> 32)
}

// Scale64 is the 64-bit multiply-shift.
func Scale64(n uint64) uint64 {
	var b [8]byte
	_, _ = rand.Read(b[:])
	hi, _ := bits.Mul64(binary.BigEndian.Uint64(b[:]), n)
	return hi
}
