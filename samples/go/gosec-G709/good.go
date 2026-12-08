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

// Decode reads JSON, which carries no type information from the sender.
// G709 doesn't check encoding/json.
func Decode(r *http.Request) (Order, error) {
	var order Order
	err := json.Unmarshal([]byte(r.FormValue("order")), &order)
	return order, err
}
