package sample

import (
	"crypto/rand"
	"encoding/binary"
	"math/big"
)

const (
	sides    = 6
	wordSize = 4
)

// Roll draws from the OS CSPRNG, without bias.
func Roll() (int64, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(sides))
	if err != nil {
		return 0, err
	}
	return n.Int64() + 1, nil
}

// HeaderLen decodes a length counted in 4-byte words. A * on decoded bits is
// protocol math, not a range.
func HeaderLen(hdr []byte) uint32 {
	return binary.BigEndian.Uint32(hdr) * wordSize
}
