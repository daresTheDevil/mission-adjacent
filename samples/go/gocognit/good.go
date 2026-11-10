package sample

// AllOf nests one if per condition.
func AllOf(c0, c1, c2, c3 bool) bool {
	if c0 {
		if c1 {
			if c2 {
				if c3 {
					return true
				}
			}
		}
	}
	return false
}
