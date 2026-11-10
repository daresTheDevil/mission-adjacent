package sample

// AllOf nests one if per condition.
func AllOf(c0, c1, c2, c3, c4, c5 bool) bool {
	if c0 {
		if c1 {
			if c2 {
				if c3 {
					if c4 {
						if c5 {
							return true
						}
					}
				}
			}
		}
	}
	return false
}
