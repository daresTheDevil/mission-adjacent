package sample

import (
	"errors"
	"os"
)

// AuthHeader reads the token from the environment at run time.
func AuthHeader() (string, error) {
	token, ok := os.LookupEnv("API_TOKEN")
	if !ok {
		return "", errors.New("API_TOKEN isn't set")
	}
	return "Bearer " + token, nil
}
