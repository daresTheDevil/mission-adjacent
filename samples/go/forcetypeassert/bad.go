package sample

// AsInt panics when v isn't an int.
func AsInt(v any) int {
	return v.(int)
}
