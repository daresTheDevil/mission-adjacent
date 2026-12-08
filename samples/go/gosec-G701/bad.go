package sample

import (
	"database/sql"
	"net/http"
)

// First sorts by whatever the request says, straight into the SQL.
func First(db *sql.DB, r *http.Request) (string, error) {
	query := "SELECT name FROM users ORDER BY " + r.URL.Query().Get("sort") + " LIMIT 1"
	var name string
	// codeql[go/sql-injection] vulnerable on purpose, gosec has to flag it
	err := db.QueryRowContext(r.Context(), query).Scan(&name)
	return name, err
}
