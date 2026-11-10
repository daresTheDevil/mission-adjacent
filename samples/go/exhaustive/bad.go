package sample

// Color is an enum.
type Color int

// The colors.
const (
	Red Color = iota
	Green
	Blue
)

// Name forgets Blue.
func Name(c Color) string {
	switch c {
	case Red:
		return "red"
	case Green:
		return "green"
	}
	return ""
}
