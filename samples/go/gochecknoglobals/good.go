package sample

// Counter keeps its count to itself.
type Counter struct {
	n int
}

// Next bumps this counter.
func (c *Counter) Next() int {
	c.n++
	return c.n
}
