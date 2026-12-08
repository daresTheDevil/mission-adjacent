package sample

import (
	"encoding/gob"
	"net/http"
	"strings"
)

// Order is what a client sends.
type Order struct {
	ID    int64
	Items []string
}

// Decode gob-decodes what the client sent. gob trusts the sender's types and sizes.
func Decode(r *http.Request) (Order, error) {
	var order Order
	err := gob.NewDecoder(strings.NewReader(r.FormValue("order"))).Decode(&order)
	return order, err
}
