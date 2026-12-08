package sample

import (
	"context"
	"database/sql"
)

// FindID puts the name into the SQL with +.
func FindID(ctx context.Context, db *sql.DB, name string) (int64, error) {
	row := db.QueryRowContext(ctx, "SELECT id FROM users WHERE name = '"+name+"'")
	var id int64
	err := row.Scan(&id)
	return id, err
}
