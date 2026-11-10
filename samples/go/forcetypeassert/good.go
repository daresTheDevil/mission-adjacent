package sample

// AsInt says whether v was an int.
func AsInt(v any) (int, bool) {
	n, ok := v.(int)
	return n, ok
}
