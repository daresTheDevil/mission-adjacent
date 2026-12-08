package sample

import (
	"context"
	"database/sql"
)

// FindID passes the name as a parameter.
func FindID(ctx context.Context, db *sql.DB, name string) (int64, error) {
	row := db.QueryRowContext(ctx, "SELECT id FROM users WHERE name = $1", name)
	var id int64
	err := row.Scan(&id)
	return id, err
}
