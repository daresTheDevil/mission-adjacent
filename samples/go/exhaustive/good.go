package sample

// Color is an enum.
type Color int

// The colors.
const (
	Red Color = iota
	Green
	Blue
)

// Name covers every color.
func Name(c Color) string {
	switch c {
	case Red:
		return "red"
	case Green:
		return "green"
	case Blue:
		return "blue"
	}
	return ""
}
