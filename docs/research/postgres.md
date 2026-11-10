# Postgres migration rules

Question: which of the squawk rules the Postgres configs run can I back with the PostgreSQL manual, and which are squawk's own call?

Checked on 2026-11-09.

The Postgres configs are squawk with its defaults (baseline) plus two opt-in bans (strict). That's 53 rules at strict. 28 of them rest on something the manual says, in 22 rows. The other 25 are squawk's, mostly deploy rules: code that's still running breaks when a migration drops or renames what it uses. The manual documents the commands. It doesn't tell anyone how to deploy.

## Sources

| Source | Version, date | URL | Notes |
|---|---|---|---|
| PostgreSQL manual | 18, read 2026-11-09 | [docs/18](https://www.postgresql.org/docs/18/) | 18 is the newest release. 19 has been at RC 1 since 2026-10-15 ([versioning page](https://www.postgresql.org/support/versioning/)). PostgreSQL License, quoting is fine. |
| PostgreSQL manual, REPACK | 19 RC 1 | [sql-repack](https://www.postgresql.org/docs/19/sql-repack.html) | Only for PG-6. Not released. |
| squawk source | v2.70.0, commit `aef68d4`, 2026-10-15 | [github.com/sbdchd/squawk](https://github.com/sbdchd/squawk/tree/v2.70.0) | Which rules are opt-in: `is_opt_in()` in `crates/squawk_linter/src/lib.rs`. Each rule's stated reason: `docs/docs/<rule>.md`. |
| squawk 2.70.0, run | `squawk-cli` 2.70.0 from npm | | Every behavior below was seen by running it, at `--pg-version=19` unless noted. `verify:postgres` keeps it that way. |

## How the rows read

IDs are mine and match `docs/applicability.json`. Each row has the manual's words, the squawk rule that checks them, the rigor it's on at, and what it misses. A rule is `exact` when squawk flags every statement of the shape the manual warns about, and a proxy when it doesn't. Flagging more than it needs to doesn't make it a proxy.

Everything not marked strict is on at baseline.

## Index builds

### PG-1. Build indexes concurrently

[CREATE INDEX, CONCURRENTLY](https://www.postgresql.org/docs/18/sql-createindex.html#SQL-CREATEINDEX-CONCURRENTLY): "a standard index build locks out writes (but not reads) on the table until it's done."

squawk `require-concurrent-index-creation`. It fires on every `CREATE INDEX` without `CONCURRENTLY`, even on a table created earlier in the same file.

### PG-2. Drop indexes concurrently

[DROP INDEX, CONCURRENTLY](https://www.postgresql.org/docs/18/sql-dropindex.html): "A normal DROP INDEX acquires an ACCESS EXCLUSIVE lock on the table, blocking other accesses until the index drop can be completed."

squawk `require-concurrent-index-deletion`.

### PG-3. Reindex concurrently

[REINDEX, Notes](https://www.postgresql.org/docs/18/sql-reindex.html#SQL-REINDEX-CONCURRENTLY): "REINDEX locks out writes but not reads of the index's parent table. It also takes an ACCESS EXCLUSIVE lock on the specific index being processed, which will block reads that attempt to use that index." And: "REINDEX blocks virtually any queries except for some prepared queries whose plan has been cached and which don't use this very index."

squawk `require-concurrent-reindex`.

### PG-4. Concurrent operations run outside a transaction, and can fail halfway

[CREATE INDEX, Building Indexes Concurrently](https://www.postgresql.org/docs/18/sql-createindex.html#SQL-CREATEINDEX-CONCURRENTLY): "a regular CREATE INDEX command can be performed within a transaction block, but CREATE INDEX CONCURRENTLY cannot." DROP INDEX says the same of `DROP INDEX CONCURRENTLY`, and [ALTER TABLE, DETACH PARTITION](https://www.postgresql.org/docs/18/sql-altertable.html#SQL-ALTERTABLE-DETACH-PARTITION) says "CONCURRENTLY cannot be run in a transaction block".

A failed build leaves something behind: "the CREATE INDEX command will fail but leave behind an 'invalid' index. This index will be ignored for querying purposes because it might be incomplete; however it will still consume update overhead." For a unique one, "the 'invalid' index continues to enforce its uniqueness constraint afterwards."

squawk `ban-concurrent-index-creation-in-transaction`. Proxy. It only flags `CREATE INDEX CONCURRENTLY`, and only when it sees `BEGIN` in the file or `assume_in_transaction` is set. Inside `BEGIN`, `DROP INDEX CONCURRENTLY`, `REINDEX INDEX CONCURRENTLY` and `DETACH PARTITION ... CONCURRENTLY` all pass squawk. Postgres rejects them at run time, so that's a late error, not a silent one.

The INVALID index is review: after a concurrent build, check `pg_index.indisvalid`. The manual's fix is to drop the index and build it again.

### PG-5. Detach partitions concurrently

[ALTER TABLE, Description](https://www.postgresql.org/docs/18/sql-altertable.html): "An ACCESS EXCLUSIVE lock is acquired unless explicitly noted." `DETACH PARTITION` only notes a lower lock for `CONCURRENTLY`: "it runs using a reduced lock level to avoid blocking other sessions that might be accessing the partitioned table."

squawk `require-concurrent-partition-detach`.

## Rewrites and long locks

### PG-6. No VACUUM FULL or CLUSTER on a live table

[VACUUM](https://www.postgresql.org/docs/18/sql-vacuum.html): `VACUUM FULL` "requires an ACCESS EXCLUSIVE lock on each table while it is being processed." [CLUSTER](https://www.postgresql.org/docs/18/sql-cluster.html): "This prevents any other database operations (both reads and writes) from operating on the table until the CLUSTER is finished."

squawk `prefer-repack`. Proxy. It only fires when `pg_version` is 19 or later, because its fix is [REPACK](https://www.postgresql.org/docs/19/sql-repack.html), new in 19: "an ACCESS EXCLUSIVE lock is acquired on it, unless the CONCURRENTLY option is given." At `--pg-version=18`, or with no version set, the sample is silent. Neither config sets `pg_version`, so on 18 nothing here flags `VACUUM FULL` or `CLUSTER`.

### PG-9. Add foreign keys and CHECKs as NOT VALID, then validate

[ALTER TABLE, ADD table_constraint](https://www.postgresql.org/docs/18/sql-altertable.html#SQL-ALTERTABLE-DESC-ADD-TABLE-CONSTRAINT): "ADD FOREIGN KEY requires only a SHARE ROW EXCLUSIVE lock", and it "also acquires a SHARE ROW EXCLUSIVE lock on the referenced table". [Notes](https://www.postgresql.org/docs/18/sql-altertable.html#SQL-ALTERTABLE-NOTES): "Scanning a large table to verify new foreign-key, check, or not-null constraints can take a long time, and other updates to the table are locked out until the ALTER TABLE ADD CONSTRAINT command is committed." With `NOT VALID` the scan is skipped, and "validation acquires only a SHARE UPDATE EXCLUSIVE lock on the table being altered."

squawk `adding-foreign-key-constraint` and `constraint-missing-not-valid`. The second fires on a plain `ADD CONSTRAINT ... CHECK` too.

### PG-10. SET NOT NULL scans the table

[ALTER TABLE, SET/DROP NOT NULL](https://www.postgresql.org/docs/18/sql-altertable.html#SQL-ALTERTABLE-DESC-SET-DROP-NOT-NULL): "Ordinarily this is checked during the ALTER TABLE by scanning the entire table, unless NOT VALID is specified; however, if a valid CHECK constraint exists (and is not dropped in the same command) which proves no NULL can exist, then the table scan is skipped."

squawk `adding-not-nullable-field`.

### PG-11. Some new columns rewrite the table

[ALTER TABLE, Notes](https://www.postgresql.org/docs/18/sql-altertable.html#SQL-ALTERTABLE-NOTES): "Adding a column with a volatile DEFAULT (e.g., clock_timestamp()), a stored generated column, an identity column, or a column with a domain data type that has constraints will cause the entire table and its indexes to be rewritten." A non-volatile default is stored in the catalog, and "In neither case is a rewrite of the table required."

squawk `adding-field-with-default`. Proxy. It fires on `DEFAULT gen_random_uuid()`, a stored generated column and an identity column. It passes `DEFAULT 0`, which is right. It also passes `ADD COLUMN c my_domain` whatever the domain's constraints. PG-14 flags the domain when it's created, which covers most of that gap.

### PG-12. Add unique and primary keys from an existing index

[ALTER TABLE, ADD table_constraint](https://www.postgresql.org/docs/18/sql-altertable.html#SQL-ALTERTABLE-DESC-ADD-TABLE-CONSTRAINT): "most forms of ADD table_constraint require an ACCESS EXCLUSIVE lock". [ADD table_constraint_using_index](https://www.postgresql.org/docs/18/sql-altertable.html#SQL-ALTERTABLE-DESC-ADD-TABLE-CONSTRAINT-USING-INDEX) takes an index built earlier, which can be built `CONCURRENTLY`, and "In all other cases, this is a fast operation." The exception is a primary key over columns not yet `NOT NULL`, which needs a full scan.

squawk `disallowed-unique-constraint` flags `ADD CONSTRAINT ... UNIQUE` without `USING INDEX`. `adding-serial-primary-key-field` flags `ADD COLUMN ... PRIMARY KEY` on an existing table.

### PG-13. Changing a column's type rewrites the table

[ALTER TABLE, Notes](https://www.postgresql.org/docs/18/sql-altertable.html#SQL-ALTERTABLE-NOTES): "Changing the type of an existing column will normally cause the entire table and its indexes to be rewritten." The exception is a binary-coercible change, and even then "indexes will still be rebuilt unless the system can verify that the new index would be logically equivalent to the existing one."

squawk `changing-column-type`. It flags every type change, including `text` to `varchar`, which skips the rewrite. That one still takes ACCESS EXCLUSIVE, so the flag isn't wrong.

### PG-14. Domain constraints check every column at once

[ALTER DOMAIN, ADD domain_constraint](https://www.postgresql.org/docs/18/sql-alterdomain.html): "When a new constraint is added to a domain, all columns using that domain will be checked against the newly added constraint." And PG-11: a column of a constrained domain type rewrites the table when it's added.

squawk `ban-alter-domain-with-add-constraint` and `ban-create-domain-with-constraint`.

## Waiting on locks

### PG-7. Set lock_timeout before DDL

[13.3.4 Deadlocks](https://www.postgresql.org/docs/18/explicit-locking.html#LOCKING-DEADLOCKS): "So long as no deadlock situation is detected, a transaction seeking either a table-level or row-level lock will wait indefinitely for conflicting locks to be released." [19.11.1 lock_timeout](https://www.postgresql.org/docs/18/runtime-config-client.html#GUC-LOCK-TIMEOUT): "Abort any statement that waits longer than the specified amount of time while attempting to acquire a lock". It's 0 by default, which "disables the timeout".

squawk `require-lock-timeout`.

Not in the manual: that queries arriving after a waiting `ALTER TABLE` queue behind it, so one slow read plus one migration stops the table. That's how lock queues behave in practice and it's why the rule matters, but I didn't find it said in the 18 manual. Also not in the manual: how short the timeout should be. That's the repo's call.

### PG-8. Set statement_timeout

[19.11.1 statement_timeout](https://www.postgresql.org/docs/18/runtime-config-client.html#GUC-STATEMENT-TIMEOUT): "Abort any statement that takes more than the specified amount of time." 0, the default, disables it.

squawk `require-statement-timeout`.

## Things people misread

### PG-15. Enum values are forever

[8.7.4 Implementation Details](https://www.postgresql.org/docs/18/datatype-enum.html#DATATYPE-ENUM-IMPLEMENTATION-DETAILS): "Existing values cannot be removed from an enum type, nor can the sort ordering of such values be changed, short of dropping and re-creating the enum type." [ALTER TYPE, Notes](https://www.postgresql.org/docs/18/sql-altertype.html): a value added inside a transaction block "cannot be used until after the transaction has been committed."

squawk `require-enum-value-ordering` flags `ADD VALUE` without `BEFORE` or `AFTER`, since the order can't be fixed later. Strict adds `ban-add-enum-value`, which flags any `ADD VALUE`: the new value reaches code that doesn't know it. It's opt-in in squawk.

### PG-16. Turning row security on hides everything

[5.9 Row Security Policies](https://www.postgresql.org/docs/18/ddl-rowsecurity.html): "If no policy exists for the table, a default-deny policy is used, meaning that no rows are visible or can be modified." And "the table's owner is typically not subject to row security policies", so a test run as the owner passes.

Strict adds squawk `ban-alter-row-level-security`, which flags `ENABLE`, `DISABLE`, `FORCE` and `NO FORCE ROW LEVEL SECURITY`. It's opt-in in squawk.

### PG-17. TRUNCATE CASCADE reaches further than it reads

[TRUNCATE, CASCADE](https://www.postgresql.org/docs/18/sql-truncate.html): "Automatically truncate all tables that have foreign-key references to any of the named tables, or to any tables added to the group due to CASCADE."

squawk `ban-truncate-cascade`.

### PG-18. Transactions don't nest

[BEGIN](https://www.postgresql.org/docs/18/sql-begin.html): "all statements after a BEGIN command will be executed in a single transaction until an explicit COMMIT or ROLLBACK is given." And "Issuing BEGIN when already inside a transaction block will provoke a warning message. The state of the transaction is not affected."

squawk `ban-uncommitted-transaction` flags a `BEGIN` with no `COMMIT`. `transaction-nesting` flags a repeated `BEGIN` or `COMMIT`.

### PG-19. Long identifiers get cut

[4.1.1 Identifiers and Key Words](https://www.postgresql.org/docs/18/sql-syntax-lexical.html#SQL-SYNTAX-IDENTIFIERS): "longer names can be written in commands, but they will be truncated. By default, NAMEDATALEN is 64 so the maximum identifier length is 63 bytes."

squawk `identifier-too-long`.

## Types

### PG-20. integer runs out

[8.1.1 Integer Types](https://www.postgresql.org/docs/18/datatype-numeric.html#DATATYPE-INT), Table 8.2: `integer` is "-2147483648 to +2147483647" and `smallint` is "-32768 to +32767".

squawk `prefer-bigint-over-int` and `prefer-bigint-over-smallint`. Proxy. It can't tell a counter that grows from a column that never will. Both are on by default at 2.70.0, on `CREATE TABLE` and on `ALTER TABLE ... ADD COLUMN`.

### PG-21. char(n) is padded and slow

[8.3 Character Types](https://www.postgresql.org/docs/18/datatype-character.html): "character(n) is usually the slowest of the three because of its additional storage costs. In most situations text or character varying should be used instead."

squawk `ban-char-field`.

### PG-22. timestamp drops the zone without telling you

[8.5.1.3 Time Stamps](https://www.postgresql.org/docs/18/datatype-datetime.html#DATATYPE-DATETIME-INPUT-TIME-STAMPS): "In a value that has been determined to be timestamp without time zone, PostgreSQL will silently ignore any time zone indication."

squawk `prefer-timestamp-tz`. The docs page is `prefer-timestamptz`, but the rule reports itself as `prefer-timestamp-tz`, and that's the name the samples and rows use.

## squawk's own calls

These run at baseline because squawk turns them on. I keep them, and the applicability page lists them under "Not from any standard" with the reason.

| Rule | Why it's there | Source |
|---|---|---|
| `ban-drop-column`, `ban-drop-table`, `ban-drop-database`, `ban-drop-schema` | Code that's still running reads it, and the data doesn't come back. | squawk |
| `ban-drop-domain`, `ban-drop-extension`, `ban-drop-function`, `ban-drop-sequence`, `ban-drop-type`, `ban-drop-view` | Code that's still running uses it. | squawk |
| `ban-drop-constraint`, `ban-drop-default`, `ban-drop-not-null`, `ban-drop-generated-expression`, `ban-alter-identity` | Code that's still running relies on what this removes: an `ON CONFLICT` arbiter, a default, a `NOT NULL`, a computed value, how inserts get an id. | squawk |
| `renaming-column`, `renaming-table`, `renaming-object`, `ban-set-schema` | Code that's still running uses the old name. | squawk |
| `adding-required-field` | A new `NOT NULL` column with no default fails on a table with rows, and old inserts fail once it's there. | squawk |
| `ban-duplicate-column-assignments` | Postgres rejects it at run time. I didn't find the error on the manual's UPDATE page. | squawk |
| `prefer-identity` | squawk: "Serial types make permissions and schema management difficult." The manual calls serial "merely a notational convenience" for unique identifier columns and doesn't say to avoid it. | squawk, [8.1.4](https://www.postgresql.org/docs/18/datatype-numeric.html) |
| `prefer-text-field` | squawk: changing a `varchar` length "requires an ACCESS EXCLUSIVE lock". The manual says there's "no performance difference" between the three character types, which isn't the same claim. | squawk, [8.3](https://www.postgresql.org/docs/18/datatype-character.html) |
| `prefer-robust-stmts` | A migration that fails halfway can be rerun if each statement has `IF EXISTS` or `IF NOT EXISTS`. | squawk |
| `unused-ignore` | Flags a `-- squawk-ignore` naming a rule squawk doesn't have. | squawk, `ignore.rs` |

The deploy rules are the ones I'd defend hardest. They're also the ones the manual can't back, because it describes one database, not two versions of an app talking to it during a deploy.

## Where the rules fight

`prefer-robust-stmts` fires on every `ALTER TABLE ... ADD CONSTRAINT`, since it can't be guarded with `IF NOT EXISTS`. The usual guard, `DROP CONSTRAINT IF EXISTS` first, trips `ban-drop-constraint`. So no plain-SQL constraint add is silent under either config. Both stay on. A constraint add gets a `-- squawk-ignore prefer-robust-stmts` line, so every exception shows in the migration.

## Defaults at 2.70.0

`is_opt_in()` in `crates/squawk_linter/src/lib.rs` lists 27 opt-in rules. The other 51 are on by default. Baseline is those 51. Strict adds `ban-add-enum-value` and `ban-alter-row-level-security`.

This was checked by running squawk, not by reading its docs. Every one of the 53 has a bad sample in `samples/postgres/`, and `verify:postgres` fails if a sample stops firing at its rigor, or fires at baseline when only strict should. `check:applicability` asks the same question per row: it runs squawk on the rule's sample under the rigor the row claims.

What that can't catch: a rule squawk adds to its defaults in a later version. Nothing here lists squawk's rules from the binary. A new default shows up the first time it fires on a real migration, and then it needs a sample and a row.

## Not here

- Review-only pitfalls: NULL in a predicate, read-modify-write races, long transactions, queue tables, RLS holes, `SECURITY DEFINER`. They need review rows, which come later.
- `sqlc vet`. It isn't installed yet.

## Answer

squawk's defaults hold up. 28 of the 53 rules strict runs trace to the PostgreSQL 18 manual, almost all about locks and rewrites on tables that are in use. The rest are deploy rules and squawk's taste, and I'd keep them anyway.

Three gaps are worth knowing:

- `ban-concurrent-index-creation-in-transaction` only covers `CREATE INDEX`.
- `adding-field-with-default` misses a column of a constrained domain type.
- `prefer-repack` is silent on 18.

The first is a late error, since Postgres rejects the rest inside a transaction anyway. The second is a silent rewrite under ACCESS EXCLUSIVE, rare because the domain itself gets flagged. The third leaves `VACUUM FULL` and `CLUSTER` to review until 19 ships.

Two more come from what squawk can read, not from its rules. Both were seen on 2.70.0. A psql variable like `:'name'` is a syntax error, and nothing after it in that file is checked. SQL built at run time, by `\gexec` or `EXECUTE` in a `DO` block, isn't checked at all. [adopting.md](../adopting.md#postgres) says what to do about each.
