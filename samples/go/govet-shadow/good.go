package sample

import "os"

// Size uses a new name inside the if.
func Size(path string) (int64, error) {
	info, err := os.Stat(path)
	if err == nil {
		f, openErr := os.Open(path)
		if openErr != nil {
			return 0, openErr
		}
		return info.Size(), f.Close()
	}
	return 0, err
}
