package sample

import (
	"context"
	"database/sql"
	"fmt"
)

// Rename puts the name into the SQL with Sprintf.
func Rename(ctx context.Context, db *sql.DB, id int64, name string) error {
	query := fmt.Sprintf("UPDATE users SET name = '%s' WHERE id = %d", name, id)
	_, err := db.ExecContext(ctx, query)
	return err
}
