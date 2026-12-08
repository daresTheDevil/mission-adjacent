package sample

import (
	"context"
	"database/sql"
)

// Rename passes the name as a parameter.
func Rename(ctx context.Context, db *sql.DB, id int64, name string) error {
	_, err := db.ExecContext(ctx, "UPDATE users SET name = $1 WHERE id = $2", name, id)
	return err
}
