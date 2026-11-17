# Postgres examples

<!-- Generated from samples/postgres/. Edit a sample, then run `pnpm --filter harness examples`. -->

What each squawk rule in the Postgres configs flags. CI runs squawk on every sample here: each bad one has to fire under the rigor it says, and each good one has to stay quiet. Only the rule's own message is shown. Most samples also trip `require-lock-timeout` and `require-statement-timeout`, which have samples of their own.

- [adding-field-with-default](#adding-field-with-default)
- [adding-foreign-key-constraint](#adding-foreign-key-constraint)
- [adding-not-nullable-field](#adding-not-nullable-field)
- [adding-required-field](#adding-required-field)
- [adding-serial-primary-key-field](#adding-serial-primary-key-field)
- [ban-add-enum-value](#ban-add-enum-value)
- [ban-alter-domain-with-add-constraint](#ban-alter-domain-with-add-constraint)
- [ban-alter-identity](#ban-alter-identity)
- [ban-alter-row-level-security](#ban-alter-row-level-security)
- [ban-char-field](#ban-char-field)
- [ban-concurrent-index-creation-in-transaction](#ban-concurrent-index-creation-in-transaction)
- [ban-create-domain-with-constraint](#ban-create-domain-with-constraint)
- [ban-drop-column](#ban-drop-column)
- [ban-drop-constraint](#ban-drop-constraint)
- [ban-drop-database](#ban-drop-database)
- [ban-drop-default](#ban-drop-default)
- [ban-drop-domain](#ban-drop-domain)
- [ban-drop-extension](#ban-drop-extension)
- [ban-drop-function](#ban-drop-function)
- [ban-drop-generated-expression](#ban-drop-generated-expression)
- [ban-drop-not-null](#ban-drop-not-null)
- [ban-drop-schema](#ban-drop-schema)
- [ban-drop-sequence](#ban-drop-sequence)
- [ban-drop-table](#ban-drop-table)
- [ban-drop-type](#ban-drop-type)
- [ban-drop-view](#ban-drop-view)
- [ban-duplicate-column-assignments](#ban-duplicate-column-assignments)
- [ban-set-schema](#ban-set-schema)
- [ban-truncate-cascade](#ban-truncate-cascade)
- [ban-uncommitted-transaction](#ban-uncommitted-transaction)
- [changing-column-type](#changing-column-type)
- [constraint-missing-not-valid](#constraint-missing-not-valid)
- [disallowed-unique-constraint](#disallowed-unique-constraint)
- [identifier-too-long](#identifier-too-long)
- [prefer-bigint-over-int](#prefer-bigint-over-int)
- [prefer-bigint-over-smallint](#prefer-bigint-over-smallint)
- [prefer-identity](#prefer-identity)
- [prefer-repack](#prefer-repack)
- [prefer-robust-stmts](#prefer-robust-stmts)
- [prefer-text-field](#prefer-text-field)
- [prefer-timestamp-tz](#prefer-timestamp-tz)
- [renaming-column](#renaming-column)
- [renaming-object](#renaming-object)
- [renaming-table](#renaming-table)
- [require-concurrent-index-creation](#require-concurrent-index-creation)
- [require-concurrent-index-deletion](#require-concurrent-index-deletion)
- [require-concurrent-partition-detach](#require-concurrent-partition-detach)
- [require-concurrent-reindex](#require-concurrent-reindex)
- [require-enum-value-ordering](#require-enum-value-ordering)
- [require-lock-timeout](#require-lock-timeout)
- [require-statement-timeout](#require-statement-timeout)
- [transaction-nesting](#transaction-nesting)
- [unused-ignore](#unused-ignore)

## adding-field-with-default

Baseline. Cited by PG-11 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
ALTER TABLE widget
  ADD COLUMN IF NOT EXISTS token uuid
  DEFAULT gen_random_uuid();
```

</td>
<td>

```sql
-- Add the column with no default, then set one.
-- Backfill old rows in batches.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
ALTER TABLE widget ADD COLUMN IF NOT EXISTS token uuid;
ALTER TABLE widget
  ALTER COLUMN token SET DEFAULT gen_random_uuid();
COMMIT;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:3: Adding a generated column requires a table rewrite with an `ACCESS
  EXCLUSIVE` lock. In Postgres versions 11+, non-VOLATILE DEFAULTs can be added
  without a rewrite. Add the column as nullable, backfill existing rows, and add
  a trigger to update the column on write instead.
```

## adding-foreign-key-constraint

Baseline. Cited by PG-9 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
ALTER TABLE widget
  ADD CONSTRAINT widget_owner_fk
  FOREIGN KEY (owner_id) REFERENCES owner (id);
```

</td>
<td>

```sql
-- NOT VALID skips the scan. VALIDATE in a later
-- migration takes a weaker lock.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
ALTER TABLE widget
  ADD CONSTRAINT widget_owner_fk
  FOREIGN KEY (owner_id) REFERENCES owner (id)
  NOT VALID;
COMMIT;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:2: Adding a foreign key constraint requires a table scan and a `SHARE
  ROW EXCLUSIVE` lock on both tables, which blocks writes to each table. Add
  `NOT VALID` to the constraint in one transaction and then VALIDATE the
  constraint in a separate transaction.
```

## adding-not-nullable-field

Baseline. Cited by PG-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
ALTER TABLE widget ALTER COLUMN name SET NOT NULL;
```

</td>
<td>

```sql
-- A validated CHECK lets SET NOT NULL skip the scan.
-- Validate it in a later migration, then SET NOT NULL.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
ALTER TABLE widget
  ADD CONSTRAINT widget_name_not_null
  CHECK (name IS NOT NULL) NOT VALID;
COMMIT;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Setting a column `NOT NULL` blocks reads while the table is scanned.
  Make the field nullable and use a `CHECK` constraint instead.
```

## adding-required-field

Baseline. Not from a standard. squawk's default. A new NOT NULL column with no default fails on a table with rows, and old code's inserts fail once it's there. Postgres reports both, but no manual page says to avoid it.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
ALTER TABLE widget
  ADD COLUMN IF NOT EXISTS sku text NOT NULL;
```

</td>
<td>

```sql
-- A constant default fills existing rows without a rewrite.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
ALTER TABLE widget
  ADD COLUMN IF NOT EXISTS sku text NOT NULL DEFAULT '';
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:2: Adding a new column that is `NOT NULL` and has no default value to an
  existing table effectively makes it required. Make the field nullable or add a
  non-VOLATILE DEFAULT
```

## adding-serial-primary-key-field

Baseline. Cited by PG-12 in [applicability](../applicability.md).

Fails:

```sql
ALTER TABLE widget
  ADD COLUMN IF NOT EXISTS id serial PRIMARY KEY;
```

squawk says:

```text
bad.sql:2: Adding a primary key constraint requires an `ACCESS EXCLUSIVE` lock
  that will block all reads and writes to the table while the primary key index
  is built. Add the `PRIMARY KEY` constraint `USING` an index.
```

## ban-add-enum-value

Strict only. Cited by PG-15 in [applicability](../applicability.md).

Fails:

```sql
ALTER TYPE widget_status ADD VALUE IF NOT EXISTS 'archived';
```

squawk says:

```text
bad.sql:1: Adding an enum value changes the set of values existing clients can
  receive.
```

## ban-alter-domain-with-add-constraint

Baseline. Cited by PG-14 in [applicability](../applicability.md).

Fails:

```sql
ALTER DOMAIN positive_int
  ADD CONSTRAINT positive CHECK (VALUE > 0);
```

squawk says:

```text
bad.sql:2: Domains with constraints have poor support for online migrations. Use
  table and column constraints instead.
```

## ban-alter-identity

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running inserts the way it did before, and changing identity can make those inserts fail. squawk's default.

Fails:

```sql
ALTER TABLE widget ALTER COLUMN id DROP IDENTITY IF EXISTS;
```

squawk says:

```text
bad.sql:1: Changing column identity may break inserts from existing clients.
```

## ban-alter-row-level-security

Strict only. Cited by PG-16 in [applicability](../applicability.md).

Fails:

```sql
ALTER TABLE widget DISABLE ROW LEVEL SECURITY;
```

squawk says:

```text
bad.sql:1: Changing row level security may change access for existing clients.
```

## ban-char-field

Baseline. Cited by PG-21 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE TABLE IF NOT EXISTS widget (code char(4));
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (code text);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Using `character` is likely a mistake and should almost always be
  replaced by `text` or `varchar`.
```

## ban-concurrent-index-creation-in-transaction

Baseline. Cited by PG-4 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
BEGIN;
CREATE INDEX CONCURRENTLY IF NOT EXISTS widget_name_idx
  ON widget (name);
COMMIT;
```

</td>
<td>

```sql
-- No BEGIN. CONCURRENTLY can't run inside a transaction.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE INDEX CONCURRENTLY IF NOT EXISTS widget_name_idx
  ON widget (name);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:2: While regular index creation can happen inside a transaction, this is
  not allowed when the `CONCURRENTLY` option is used. Build the index outside
  any transactions.
```

## ban-create-domain-with-constraint

Baseline. Cited by PG-14 in [applicability](../applicability.md).

Fails:

```sql
CREATE DOMAIN positive_int AS bigint CHECK (VALUE > 0);
```

squawk says:

```text
bad.sql:1: Domains with constraints have poor support for online migrations. Use
  table and column constraints instead.
```

## ban-drop-column

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still reads the column, and the data doesn't come back. squawk's default.

Fails:

```sql
ALTER TABLE widget DROP COLUMN IF EXISTS name;
```

squawk says:

```text
bad.sql:1: Dropping a column may break existing clients.
```

## ban-drop-constraint

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running may rely on the constraint, for example as an ON CONFLICT arbiter. squawk's default.

Fails:

```sql
ALTER TABLE widget
  DROP CONSTRAINT IF EXISTS widget_name_check;
```

squawk says:

```text
bad.sql:2: Dropping a constraint may remove a guarantee that existing clients
  assume.
```

## ban-drop-database

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still uses it, and the data doesn't come back. squawk's default.

Fails:

```sql
DROP DATABASE IF EXISTS shop;
```

squawk says:

```text
bad.sql:1: Dropping a database may break existing clients.
```

## ban-drop-default

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running omits the column on insert and gets NULL or an error. squawk's default.

Fails:

```sql
ALTER TABLE widget ALTER COLUMN status DROP DEFAULT;
```

squawk says:

```text
bad.sql:1: Dropping a column default may break existing clients.
```

## ban-drop-domain

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still uses the domain. squawk's default.

Fails:

```sql
DROP DOMAIN IF EXISTS positive_int;
```

squawk says:

```text
bad.sql:1: Dropping a domain may break existing clients.
```

## ban-drop-extension

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still calls what the extension provides. squawk's default.

Fails:

```sql
DROP EXTENSION IF EXISTS pgcrypto;
```

squawk says:

```text
bad.sql:1: Dropping an extension also removes its functions, types, and other
  objects, which may break existing clients.
```

## ban-drop-function

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still calls the function. squawk's default.

Fails:

```sql
DROP FUNCTION IF EXISTS widget_total(bigint);
```

squawk says:

```text
bad.sql:1: Dropping a function may break existing clients.
```

## ban-drop-generated-expression

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running expects the column computed, and gets NULL instead. squawk's default.

Fails:

```sql
ALTER TABLE widget
  ALTER COLUMN total DROP EXPRESSION IF EXISTS;
```

squawk says:

```text
bad.sql:2: Dropping a generated expression may break existing clients.
```

## ban-drop-not-null

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running doesn't expect NULL in the column. squawk's default.

Fails:

```sql
ALTER TABLE widget ALTER COLUMN name DROP NOT NULL;
```

squawk says:

```text
bad.sql:1: Dropping a `NOT NULL` constraint may break existing clients.
```

## ban-drop-schema

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still uses the schema, and the data doesn't come back. squawk's default.

Fails:

```sql
DROP SCHEMA IF EXISTS archive;
```

squawk says:

```text
bad.sql:1: Dropping a schema may break existing clients.
```

## ban-drop-sequence

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still uses the sequence. squawk's default.

Fails:

```sql
DROP SEQUENCE IF EXISTS widget_seq;
```

squawk says:

```text
bad.sql:1: Dropping a sequence may break existing clients.
```

## ban-drop-table

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still reads the table, and the data doesn't come back. squawk's default.

Fails:

```sql
DROP TABLE IF EXISTS widget;
```

squawk says:

```text
bad.sql:1: Dropping a table may break existing clients.
```

## ban-drop-type

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still uses the type. squawk's default.

Fails:

```sql
DROP TYPE IF EXISTS widget_status;
```

squawk says:

```text
bad.sql:1: Dropping a type may break existing clients.
```

## ban-drop-view

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running still reads the view. squawk's default.

Fails:

```sql
DROP VIEW IF EXISTS widget_summary;
```

squawk says:

```text
bad.sql:1: Dropping a view may break existing clients.
```

## ban-duplicate-column-assignments

Baseline. Not from a standard. squawk's default. Postgres rejects the statement at run time and squawk says so before it ships. I didn't find the error on the manual's UPDATE page.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
UPDATE widget SET name = 'a', name = 'b';
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
UPDATE widget SET name = 'b';
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Multiple assignments to the same column `name`.
bad.sql:1: Multiple assignments to the same column `name`.
```

## ban-set-schema

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running uses the old schema-qualified name. squawk's default.

Fails:

```sql
ALTER TABLE widget SET SCHEMA archive;
```

squawk says:

```text
bad.sql:1: Moving an object to another schema may break existing clients.
```

## ban-truncate-cascade

Baseline. Cited by PG-17 in [applicability](../applicability.md).

Fails:

```sql
TRUNCATE widget CASCADE;
```

squawk says:

```text
bad.sql:1: Using `CASCADE` will recursively truncate any tables that foreign key
  to the referenced tables! So if you had foreign keys setup as `a <- b <- c`
  and truncated `a`, then `b` & `c` would also be truncated! Remove the
  `CASCADE` and specify exactly which tables you want to truncate.
```

## ban-uncommitted-transaction

Baseline. Cited by PG-18 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
BEGIN;
CREATE TABLE IF NOT EXISTS widget (id bigint);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
CREATE TABLE IF NOT EXISTS widget (id bigint);
COMMIT;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Transaction never committed or rolled back. Add a `COMMIT` or
  `ROLLBACK` statement to complete the transaction.
```

## changing-column-type

Baseline. Cited by PG-13 in [applicability](../applicability.md).

Fails:

```sql
ALTER TABLE widget ALTER COLUMN name TYPE text;
```

squawk says:

```text
bad.sql:1: Changing a column type requires an `ACCESS EXCLUSIVE` lock on the
  table which blocks reads and writes while the table is rewritten. Changing the
  type of the column may also break other clients reading from the table.
```

## constraint-missing-not-valid

Baseline. Cited by PG-9 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
ALTER TABLE widget
  ADD CONSTRAINT widget_qty_check CHECK (qty >= 0);
```

</td>
<td>

```sql
-- Validate it in a later migration.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
ALTER TABLE widget
  ADD CONSTRAINT widget_qty_check CHECK (qty >= 0)
  NOT VALID;
COMMIT;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:2: By default new constraints require a table scan and block writes to
  the table while that scan occurs. Use `NOT VALID` with a later `VALIDATE
  CONSTRAINT` call.
```

## disallowed-unique-constraint

Baseline. Cited by PG-12 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
ALTER TABLE widget
  ADD CONSTRAINT widget_sku_key UNIQUE (sku);
```

</td>
<td>

```sql
-- Build the index without blocking writes. Attach it
-- as the constraint in a later migration.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS
  widget_sku_key ON widget (sku);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:2: Adding a `UNIQUE` constraint requires an `ACCESS EXCLUSIVE` lock
  which blocks reads and writes to the table while the index is built. Create an
  index `CONCURRENTLY` and create the constraint using the index.
```

## identifier-too-long

Baseline. Cited by PG-19 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE TABLE IF NOT EXISTS widget_name_that_runs_far_past_what_postgres_keeps_before_it_truncates (id bigint);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (id bigint);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1:
  `widget_name_that_runs_far_past_what_postgres_keeps_before_it_truncates` is
  too long and will be truncated to 63 bytes.
```

## prefer-bigint-over-int

Baseline. Cited by PG-20 and MONEY-2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE TABLE IF NOT EXISTS widget (qty integer);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (qty bigint);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Using 32-bit integer fields can result in hitting the max `int`
  limit. Use 64-bit integer values instead to prevent hitting this limit.
```

## prefer-bigint-over-smallint

Baseline. Cited by PG-20 and MONEY-2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE TABLE IF NOT EXISTS widget (qty smallint);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (qty bigint);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Using 16-bit integer fields can result in hitting the max `int`
  limit. Use 64-bit integer values instead to prevent hitting this limit.
```

## prefer-identity

Baseline. Not from a standard. squawk's default. The manual calls serial "merely a notational convenience" but doesn't say to avoid it.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE TABLE IF NOT EXISTS widget (
  id bigserial PRIMARY KEY
);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY
);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:2: Serial types make schema, dependency, and permission management
  difficult. Use an `IDENTITY` column instead.
```

## prefer-repack

Baseline. Cited by PG-6 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
VACUUM FULL widget;
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
REPACK widget;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: `vacuum full` requires an `ACCESS EXCLUSIVE` lock which blocks reads
  and writes to the table. Use `repack` to rewrite the table without blocking
  reads and writes.
```

## prefer-robust-stmts

Baseline. Not from a standard. squawk's default. A migration that fails halfway can be rerun if each statement is guarded with IF EXISTS or IF NOT EXISTS. It fires on every ADD CONSTRAINT, since the DROP CONSTRAINT IF EXISTS guard trips ban-drop-constraint, so constraint adds need a squawk-ignore line.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE TABLE widget (id bigint);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (id bigint);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Missing `IF NOT EXISTS`, the migration can't be rerun if it fails
  part way through.
```

## prefer-text-field

Baseline. Not from a standard. squawk's default. Its reason is the ACCESS EXCLUSIVE lock to change a varchar(n) length later. The manual says there's no speed reason to pick a limit, not that a limit is wrong.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE TABLE IF NOT EXISTS widget (name varchar(100));
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (
  name text CHECK (char_length(name) <= 100)
);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Changing the size of a `varchar` field requires an `ACCESS EXCLUSIVE`
  lock, that will prevent all reads and writes to the table. Use a `TEXT` field
  with a `CHECK` constraint.
```

## prefer-timestamp-tz

Baseline. Cited by PG-22 and LOG-3 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE TABLE IF NOT EXISTS widget (created_at timestamp);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (created_at timestamptz);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: When Postgres stores a datetime in a `timestamp` field, Postgres
  drops the UTC offset. This means 2019-10-11 21:11:24+02 and 2019-10-11
  21:11:24-06 will both be stored as 2019-10-11 21:11:24 in the database, even
  though they are eight hours apart in time. Use `timestamptz` instead of
  `timestamp` for your column type.
```

## renaming-column

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running uses the old name. squawk's default.

Fails:

```sql
ALTER TABLE widget RENAME COLUMN name TO title;
```

squawk says:

```text
bad.sql:1: Renaming a column may break existing clients.
```

## renaming-object

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running uses the old name. squawk's default.

Fails:

```sql
ALTER INDEX widget_name_idx RENAME TO widget_title_idx;
```

squawk says:

```text
bad.sql:1: Renaming an index may break existing clients.
```

## renaming-table

Baseline. Not from a standard. Not in the manual. It's a deploy rule: code that's still running uses the old name. squawk's default.

Fails:

```sql
ALTER TABLE widget RENAME TO gadget;
```

squawk says:

```text
bad.sql:1: Renaming a table may break existing clients.
```

## require-concurrent-index-creation

Baseline. Cited by PG-1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
CREATE INDEX IF NOT EXISTS widget_name_idx ON widget (name);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE INDEX CONCURRENTLY IF NOT EXISTS widget_name_idx
  ON widget (name);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: During normal index creation, table updates are blocked, but reads
  are still allowed. Use `concurrently` to avoid blocking writes.
```

## require-concurrent-index-deletion

Baseline. Cited by PG-2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
DROP INDEX IF EXISTS widget_name_idx;
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
DROP INDEX CONCURRENTLY IF EXISTS widget_name_idx;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: A normal `DROP INDEX` acquires an `ACCESS EXCLUSIVE` lock on the
  table, blocking other accesses until the index drop can complete. Drop the
  index `CONCURRENTLY`.
```

## require-concurrent-partition-detach

Baseline. Cited by PG-5 in [applicability](../applicability.md).

Fails:

```sql
ALTER TABLE ledger DETACH PARTITION ledger_2025;
```

squawk says:

```text
bad.sql:1: Detaching a partition requires an `ACCESS EXCLUSIVE` lock, which
  prevents reads and writes to the table. Detach the partition `CONCURRENTLY`.
```

## require-concurrent-reindex

Baseline. Cited by PG-3 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
REINDEX INDEX widget_name_idx;
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
REINDEX INDEX CONCURRENTLY widget_name_idx;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Reindexing a table or index without `concurrently` blocks reads and
  writes. Use `concurrently` to avoid blocking reads and writes.
```

## require-enum-value-ordering

Baseline. Cited by PG-15 in [applicability](../applicability.md).

Fails:

```sql
ALTER TYPE widget_status ADD VALUE IF NOT EXISTS 'archived';
```

squawk says:

```text
bad.sql:1: ADD VALUE without BEFORE or AFTER appends the value to the end of the
  enum, which may result in unexpected ordering. Add `BEFORE` or `AFTER` to
  specify the position of the new enum value.
```

## require-lock-timeout

Baseline. Cited by PG-7 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
ALTER TABLE widget ADD COLUMN IF NOT EXISTS note text;
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
ALTER TABLE widget ADD COLUMN IF NOT EXISTS note text;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Missing `set lock_timeout` before potentially slow ACCESS EXCLUSIVE
  lock operations Configure a `lock_timeout` before this statement. Statement
  requires: ACCESS EXCLUSIVE lock; blocking: reads, writes, schema changes.
```

## require-statement-timeout

Baseline. Cited by PG-8 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
ALTER TABLE widget ADD COLUMN IF NOT EXISTS note text;
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
ALTER TABLE widget ADD COLUMN IF NOT EXISTS note text;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: Missing `set statement_timeout` before potentially slow operations
  Configure a `statement_timeout` before this statement
```

## transaction-nesting

Baseline. Cited by PG-18 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
BEGIN;
BEGIN;
CREATE TABLE IF NOT EXISTS widget (id bigint);
COMMIT;
COMMIT;
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
CREATE TABLE IF NOT EXISTS widget (id bigint);
COMMIT;
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:2: There is an existing transaction already in progress. Put migration
  statements in separate files to have them be in separate transactions or don't
  use the assume-in-transaction setting.
bad.sql:5: There is no transaction to `COMMIT` or `ROLLBACK`. `BEGIN` a
  transaction at an earlier point in the migration or remove this statement.
```

## unused-ignore

Baseline. Not from a standard. squawk's default. Flags a squawk-ignore comment that names a rule squawk doesn't have, which would otherwise silence nothing and look like it did.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```sql
-- squawk-ignore ban-every-mistake
CREATE TABLE IF NOT EXISTS widget (id bigint);
```

</td>
<td>

```sql
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (id bigint);
```

</td>
</tr>
</table>

squawk says:

```text
bad.sql:1: unknown name ban-every-mistake
```
