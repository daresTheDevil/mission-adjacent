package sample

import (
	"encoding/json"
	"net/http"
)

// Order is what a client sends.
type Order struct {
	ID    int64
	Items []string
}

// Decode reads JSON into one fixed type.
func Decode(r *http.Request) (Order, error) {
	var order Order
	err := json.Unmarshal([]byte(r.FormValue("order")), &order)
	return order, err
}
