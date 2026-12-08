package sample

import (
	"database/sql"
	"net/http"
)

// First picks between two fixed queries. The request only chooses which.
func First(db *sql.DB, r *http.Request) (string, error) {
	query := "SELECT name FROM users ORDER BY name LIMIT 1"
	if r.URL.Query().Get("sort") == "id" {
		query = "SELECT name FROM users ORDER BY id LIMIT 1"
	}
	var name string
	err := db.QueryRowContext(r.Context(), query).Scan(&name)
	return name, err
}
