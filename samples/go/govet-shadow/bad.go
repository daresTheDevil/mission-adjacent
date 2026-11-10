package sample

import "os"

// Size shadows err inside the if.
func Size(path string) (int64, error) {
	info, err := os.Stat(path)
	if err == nil {
		f, err := os.Open(path)
		if err != nil {
			return 0, err
		}
		return info.Size(), f.Close()
	}
	return 0, err
}
