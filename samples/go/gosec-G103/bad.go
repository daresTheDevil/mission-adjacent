package sample

import "unsafe"

// Bits reads a float's bits through unsafe.
func Bits(f float64) uint64 {
	return *(*uint64)(unsafe.Pointer(&f))
}
