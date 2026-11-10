package sample

import (
	"errors"
	"io"
)

// IsEOF finds io.EOF through wrapping.
func IsEOF(err error) bool {
	return errors.Is(err, io.EOF)
}
