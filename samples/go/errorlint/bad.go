package sample

import (
	"errors"
	"io"
)

// IsEOF misses a wrapped io.EOF.
func IsEOF(err error) bool {
	return err == io.EOF
}

var _ = errors.New
