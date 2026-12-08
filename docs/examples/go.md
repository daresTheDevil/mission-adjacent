# Go examples

<!-- Generated from samples/go/ and samples/go-gaming/. Edit a sample, then run `pnpm --filter harness examples`. -->

What each check in the Go configs flags. A folder named `gosec-G115` is gosec rule G115, `govet` alone is govet's default analyzers, and `ruleguard-noGoto` is the `noGoto` rule in `configs/go/rules.go`. The gaming layer's rules come last. CI runs golangci-lint on every sample here: each bad one has to fire under the rigor or layer it says, and each good one has to stay quiet under every config. The message is golangci-lint's own.

- [bodyclose](#bodyclose)
- [errcheck](#errcheck)
- [errorlint](#errorlint)
- [exhaustive](#exhaustive)
- [forcetypeassert](#forcetypeassert)
- [funlen](#funlen)
- [gochecknoglobals](#gochecknoglobals)
- [gocognit](#gocognit)
- [gocyclo](#gocyclo)
- [gosec-G101](#gosec-g101)
- [gosec-G103](#gosec-g103)
- [gosec-G109](#gosec-g109)
- [gosec-G115](#gosec-g115)
- [gosec-G201](#gosec-g201)
- [gosec-G202](#gosec-g202)
- [gosec-G602](#gosec-g602)
- [gosec-G701](#gosec-g701)
- [gosec-G702](#gosec-g702)
- [gosec-G703](#gosec-g703)
- [gosec-G704](#gosec-g704)
- [gosec-G705](#gosec-g705)
- [gosec-G706](#gosec-g706)
- [gosec-G707](#gosec-g707)
- [gosec-G708](#gosec-g708)
- [gosec-G709](#gosec-g709)
- [gosec-G710](#gosec-g710)
- [govet](#govet)
- [govet-shadow](#govet-shadow)
- [ineffassign](#ineffassign)
- [mnd](#mnd)
- [nilerr](#nilerr)
- [nolintlint](#nolintlint)
- [norecursion](#norecursion)
- [revive-argument-limit](#revive-argument-limit)
- [revive-modifies-parameter](#revive-modifies-parameter)
- [revive-unconditional-recursion](#revive-unconditional-recursion)
- [rowserrcheck](#rowserrcheck)
- [ruleguard-noGoto](#ruleguard-nogoto)
- [sqlclosecheck](#sqlclosecheck)
- [staticcheck](#staticcheck)
- [unused](#unused)
- [gosec-G404](#gosec-g404)
- [ruleguard-noModuloBias](#ruleguard-nomodulobias)
- [ruleguard-noWeakRandom](#ruleguard-noweakrandom)
- [ruleguard-noWeakRandomV2](#ruleguard-noweakrandomv2)

## bodyclose

Baseline. Not from a standard. Mine: what gets opened gets closed. An HTTP body left open leaks the connection. AUTOSAR A18-5-2 is the nearest rule, and it's about new and delete.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "net/http"

// Status never closes the body.
func Status(url string) (int, error) {
	resp, err := http.Get(url)
	if err != nil {
		return 0, err
	}
	return resp.StatusCode, nil
}
```

</td>
<td>

```go
package sample

import "net/http"

// Status closes the body.
func Status(url string) (code int, err error) {
	resp, err := http.Get(url)
	if err != nil {
		return 0, err
	}
	defer func() {
		if closeErr := resp.Body.Close(); err == nil {
			err = closeErr
		}
	}()
	return resp.StatusCode, nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:7: response body must be closed (bodyclose)
```

## errcheck

Baseline. Cited by P10-7, JSF AV 115, AUTOSAR A0-1-2, NUREG/CR-6463 4.2.2.1 and DATA-1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "os"

// Cleanup drops the error from os.Remove.
func Cleanup(path string) {
	os.Remove(path)
}
```

</td>
<td>

```go
package sample

import "os"

// Cleanup returns the error from os.Remove.
func Cleanup(path string) error {
	return os.Remove(path)
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:7: Error return value of `os.Remove` is not checked (errcheck)
```

## errorlint

Strict only. Not from a standard. Mine. `err == ErrX` misses a wrapped ErrX, so the check passes and the error goes unhandled.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"errors"
	"io"
)

// IsEOF misses a wrapped io.EOF.
func IsEOF(err error) bool {
	return err == io.EOF
}

var _ = errors.New
```

</td>
<td>

```go
package sample

import (
	"errors"
	"io"
)

// IsEOF finds io.EOF through wrapping.
func IsEOF(err error) bool {
	return errors.Is(err, io.EOF)
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:10: comparing with == will fail on wrapped errors. Use errors.Is to check
  for a specific error (errorlint)
```

## exhaustive

Baseline. Cited by JSF AV 194 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Color is an enum.
type Color int

// The colors.
const (
	Red Color = iota
	Green
	Blue
)

// Name forgets Blue.
func Name(c Color) string {
	switch c {
	case Red:
		return "red"
	case Green:
		return "green"
	}
	return ""
}
```

</td>
<td>

```go
package sample

// Color is an enum.
type Color int

// The colors.
const (
	Red Color = iota
	Green
	Blue
)

// Name covers every color.
func Name(c Color) string {
	switch c {
	case Red:
		return "red"
	case Green:
		return "green"
	case Blue:
		return "blue"
	}
	return ""
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:15: missing cases in expression switch: Blue (exhaustive)
```

## forcetypeassert

Strict only. Not from a standard. Mine. `x.(T)` without the ok panics on the wrong type. Same idea as TypeScript's no-unsafe-type-assertion in loud.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// AsInt panics when v isn't an int.
func AsInt(v any) int {
	return v.(int)
}
```

</td>
<td>

```go
package sample

// AsInt says whether v was an int.
func AsInt(v any) (int, bool) {
	n, ok := v.(int)
	return n, ok
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:5: type assertion must be checked (forcetypeassert)
```

## funlen

Baseline. Cited by P10-4 and JSF AV 1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Long is more than a page.
func Long() int {
	sum := 0
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	return sum
}
```

</td>
<td>

```go
package sample

// Short fits on a page.
func Short() int {
	sum := 0
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	sum += 2
	sum += 0
	sum += 1
	return sum
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:4: Function 'Long' is too long (62 > 60) (funlen)
```

## gochecknoglobals

Baseline. Cited by P10-6 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

var counter int

// Next bumps a package-level counter.
func Next() int {
	counter++
	return counter
}
```

</td>
<td>

```go
package sample

// Counter keeps its count to itself.
type Counter struct {
	n int
}

// Next bumps this counter.
func (c *Counter) Next() int {
	c.n++
	return c.n
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:3: counter is a global variable (gochecknoglobals)
```

## gocognit

Baseline. Not from a standard. Cognitive Complexity at 15, Sonar's number, same as TypeScript's cognitive-complexity. No safety standard defines it.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// AllOf nests one if per condition.
func AllOf(c0, c1, c2, c3, c4, c5 bool) bool {
	if c0 {
		if c1 {
			if c2 {
				if c3 {
					if c4 {
						if c5 {
							return true
						}
					}
				}
			}
		}
	}
	return false
}
```

</td>
<td>

```go
package sample

// AllOf nests one if per condition.
func AllOf(c0, c1, c2, c3 bool) bool {
	if c0 {
		if c1 {
			if c2 {
				if c3 {
					return true
				}
			}
		}
	}
	return false
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:4: cognitive complexity 21 of func `AllOf` is high (> 15) (gocognit)
```

## gocyclo

Baseline. Cited by JSF AV 3 and NPR 7150.2D SWE-220 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Known has one case per key. Each case is a path.
func Known(key string) bool {
	switch key {
	case "k0":
		return true
	case "k1":
		return true
	case "k2":
		return true
	case "k3":
		return true
	case "k4":
		return true
	case "k5":
		return true
	case "k6":
		return true
	case "k7":
		return true
	case "k8":
		return true
	case "k9":
		return true
	case "k10":
		return true
	case "k11":
		return true
	case "k12":
		return true
	case "k13":
		return true
	case "k14":
		return true
	case "k15":
		return true
	case "k16":
		return true
	case "k17":
		return true
	case "k18":
		return true
	case "k19":
		return true
	}
	return false
}
```

</td>
<td>

```go
package sample

// Known has one case per key. Each case is a path.
func Known(key string) bool {
	switch key {
	case "k0":
		return true
	case "k1":
		return true
	case "k2":
		return true
	case "k3":
		return true
	case "k4":
		return true
	case "k5":
		return true
	case "k6":
		return true
	case "k7":
		return true
	case "k8":
		return true
	case "k9":
		return true
	case "k10":
		return true
	case "k11":
		return true
	case "k12":
		return true
	case "k13":
		return true
	case "k14":
		return true
	case "k15":
		return true
	case "k16":
		return true
	case "k17":
		return true
	}
	return false
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:4: cyclomatic complexity 21 of func `Known` is high (> 20) (gocyclo)
```

## gosec-G101

Strict only. Cited by ASVS 13.3.1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// The key is in the source, so everyone with the repo has it.
const apiToken = "f62e5bcda4fae4f82370da0c6f20697b8f8447ef"

// AuthHeader sends the token from the source.
func AuthHeader() string {
	return "Bearer " + apiToken
}
```

</td>
<td>

```go
package sample

import (
	"errors"
	"os"
)

// AuthHeader reads the token from the environment at run time.
func AuthHeader() (string, error) {
	token, ok := os.LookupEnv("API_TOKEN")
	if !ok {
		return "", errors.New("API_TOKEN isn't set")
	}
	return "Bearer " + token, nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:4: G101: Potential hardcoded credentials (gosec)
```

## gosec-G103

Strict only. Cited by P10-9 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "unsafe"

// Bits reads a float's bits through unsafe.
func Bits(f float64) uint64 {
	return *(*uint64)(unsafe.Pointer(&f))
}
```

</td>
<td>

```go
package sample

import "math"

// Bits asks math for them.
func Bits(f float64) uint64 {
	return math.Float64bits(f)
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:7: G103: Use of unsafe calls should be audited (gosec)
```

## gosec-G109

Baseline. Cited by JSF AV 15 and AUTOSAR A4-7-1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "strconv"

// Parse narrows an int from Atoi.
func Parse(s string) (int32, error) {
	n, err := strconv.Atoi(s)
	if err != nil {
		return 0, err
	}
	return int32(n), nil
}
```

</td>
<td>

```go
package sample

import "strconv"

// Parse asks for 32 bits up front.
func Parse(s string) (int32, error) {
	n, err := strconv.ParseInt(s, 10, 32)
	if err != nil {
		return 0, err
	}
	return int32(n), nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:11: G109: Potential Integer overflow made by strconv.Atoi result
  conversion to int16/32 (gosec)
```

## gosec-G115

Baseline. Cited by JSF AV 15, JSF AV 180, AUTOSAR A4-7-1 and MONEY-2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Narrow cuts an int64 down to int32.
func Narrow(x int64) int32 {
	return int32(x)
}
```

</td>
<td>

```go
package sample

import (
	"errors"
	"math"
)

// Narrow refuses what doesn't fit.
func Narrow(x int64) (int32, error) {
	if x < math.MinInt32 || x > math.MaxInt32 {
		return 0, errors.New("out of range for int32")
	}
	return int32(x), nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:5: G115: integer overflow conversion int64 -> int32 (gosec)
```

## gosec-G201

Baseline. Cited by ASVS 1.2.4 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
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
```

</td>
<td>

```go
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
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:11: G201: SQL string formatting (gosec)
```

## gosec-G202

Baseline. Cited by ASVS 1.2.4 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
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
```

</td>
<td>

```go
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
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:10: G202: SQL string concatenation (gosec)
```

## gosec-G602

Baseline. Cited by JSF AV 15 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Past reads one past the end.
func Past() int {
	s := []int{0, 0, 0}
	return s[3]
}
```

</td>
<td>

```go
package sample

// Last reads the last element.
func Last() int {
	s := []int{0, 0, 0}
	return s[len(s)-1]
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:6: G602: slice index out of range (gosec)
```

## gosec-G701

Baseline. Cited by ASVS 1.2.4 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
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
```

</td>
<td>

```go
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
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:13: G701: SQL injection via taint analysis (gosec)
```

## gosec-G702

Baseline. Cited by ASVS 1.2.5 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"net/http"
	"os/exec"
)

// Ping hands the request's host to a shell.
func Ping(r *http.Request) ([]byte, error) {
	host := r.URL.Query().Get("host")
	// codeql[go/command-injection] vulnerable on purpose, gosec has to flag it
	return exec.CommandContext(r.Context(), "sh", "-c", "ping -c 1 "+host).Output()
}
```

</td>
<td>

```go
package sample

import (
	"context"
	"net/http"
	"os/exec"
)

// Ping runs a fixed command. The request only picks which one.
// ctx comes from the caller: G702 counts r.Context() as tainted and fires on it
// even when every argument is fixed.
func Ping(ctx context.Context, r *http.Request) ([]byte, error) {
	host := "db.internal"
	if r.URL.Query().Get("target") == "cache" {
		host = "cache.internal"
	}
	return exec.CommandContext(ctx, "ping", "-c", "1", host).Output()
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:12: G702: Command injection via taint analysis (gosec)
```

## gosec-G703

Baseline. Cited by ASVS 5.3.2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"net/http"
	"os"
	"path/filepath"
)

// Read joins the request's name onto the folder. ../ climbs out of it.
func Read(r *http.Request) ([]byte, error) {
	// codeql[go/path-injection] vulnerable on purpose, gosec has to flag it
	return os.ReadFile(filepath.Join("/srv/files", r.URL.Query().Get("name")))
}
```

</td>
<td>

```go
package sample

import (
	"errors"
	"net/http"
	"os"
)

// Read opens the folder as a root, so a name with ../ can't leave it.
func Read(r *http.Request) (data []byte, err error) {
	root, err := os.OpenRoot("/srv/files")
	if err != nil {
		return nil, err
	}
	defer func() {
		err = errors.Join(err, root.Close())
	}()
	return root.ReadFile(r.URL.Query().Get("name"))
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:12: G703: Path traversal via taint analysis (gosec)
```

## gosec-G704

Baseline. Cited by ASVS 1.3.6 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "net/http"

// Fetch gets whatever URL the request names, internal ones included.
func Fetch(r *http.Request) (*http.Response, error) {
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, r.URL.Query().Get("url"), nil)
	if err != nil {
		return nil, err
	}
	// codeql[go/request-forgery] vulnerable on purpose, gosec has to flag it
	return http.DefaultClient.Do(req)
}
```

</td>
<td>

```go
package sample

import "net/http"

// Fetch gets one of two fixed URLs. The request only picks which.
func Fetch(r *http.Request) (code int, err error) {
	url := "https://status.example.com/short"
	if r.URL.Query().Get("detail") == "full" {
		url = "https://status.example.com/full"
	}
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, url, nil)
	if err != nil {
		return 0, err
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return 0, err
	}
	defer func() {
		if closeErr := resp.Body.Close(); err == nil {
			err = closeErr
		}
	}()
	return resp.StatusCode, nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:7: G704: SSRF via taint analysis (gosec)
bad.go:12: G704: SSRF via taint analysis (gosec)
```

## gosec-G705

Baseline. Cited by ASVS 1.2.1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"fmt"
	"net/http"
)

// Greet writes the request's name into the page as HTML.
func Greet(w http.ResponseWriter, r *http.Request) error {
	// codeql[go/reflected-xss] vulnerable on purpose, gosec has to flag it
	_, err := fmt.Fprintf(w, "<p>Hello, %s</p>", r.URL.Query().Get("name"))
	return err
}
```

</td>
<td>

```go
package sample

import (
	"html/template"
	"net/http"
)

// Greet lets html/template escape the name for where it lands in the page.
func Greet(w http.ResponseWriter, r *http.Request) error {
	tmpl, err := template.New("greet").Parse("<p>Hello, {{.}}</p>")
	if err != nil {
		return err
	}
	return tmpl.Execute(w, r.URL.Query().Get("name"))
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:11: G705: XSS via taint analysis (gosec)
```

## gosec-G706

Baseline. Cited by ASVS 16.4.1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"log"
	"net/http"
)

// LogLogin logs the user name as sent. A newline in it forges a log line.
func LogLogin(r *http.Request) {
	log.Printf("login for %s", r.FormValue("user"))
}
```

</td>
<td>

```go
package sample

import (
	"log"
	"net/http"
	"strconv"
)

// LogLogin quotes the user name, so a newline shows up as \n.
func LogLogin(r *http.Request) {
	log.Printf("login for %s", strconv.Quote(r.FormValue("user")))
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:10: G706: Log injection via taint analysis (gosec)
```

## gosec-G707

Baseline. Cited by ASVS 1.3.11 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"net/http"
	"net/smtp"
)

// Notify mails the address the request sends, as given. net/smtp refuses CR
// and LF in it, but nothing checks it's one well-formed mailbox.
func Notify(r *http.Request) error {
	to := r.FormValue("email")
	msg := []byte("Subject: Welcome\r\n\r\nThanks for signing up.\r\n")
	return smtp.SendMail("mail.internal:25", nil, "noreply@example.com", []string{to}, msg)
}
```

</td>
<td>

```go
package sample

import (
	"net/http"
	"net/mail"
	"net/smtp"
)

// Notify parses the address first, so only one well-formed mailbox gets through.
func Notify(r *http.Request) error {
	to, err := mail.ParseAddress(r.FormValue("email"))
	if err != nil {
		return err
	}
	msg := []byte("Subject: Welcome\r\n\r\nThanks for signing up.\r\n")
	return smtp.SendMail("mail.internal:25", nil, "noreply@example.com", []string{to.Address}, msg)
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:13: G707: SMTP command/header injection via taint analysis (gosec)
```

## gosec-G708

Baseline. Cited by ASVS 1.3.7 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"net/http"
	"strings"
	"text/template"
)

// Subject parses the request's text as a template, with the request as its
// data. {{.Header}} in it prints every header, cookies included.
func Subject(r *http.Request) (string, error) {
	tmpl, err := template.New("subject").Parse(r.FormValue("subject"))
	if err != nil {
		return "", err
	}
	var out strings.Builder
	err = tmpl.Execute(&out, r)
	return out.String(), err
}
```

</td>
<td>

```go
package sample

import (
	"net/http"
	"strings"
	"text/template"
)

// Subject parses a fixed template. The request's name is only data.
func Subject(r *http.Request) (string, error) {
	tmpl, err := template.New("subject").Parse("Welcome, {{.}}")
	if err != nil {
		return "", err
	}
	var out strings.Builder
	err = tmpl.Execute(&out, r.FormValue("name"))
	return out.String(), err
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:12: G708: Server-side template injection via taint analysis (gosec)
```

## gosec-G709

Baseline. Cited by ASVS 1.5.2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"encoding/gob"
	"net/http"
	"strings"
)

// Order is what a client sends.
type Order struct {
	ID    int64
	Items []string
}

// Decode gob-decodes what the client sent. gob trusts the sender's types and sizes.
func Decode(r *http.Request) (Order, error) {
	var order Order
	err := gob.NewDecoder(strings.NewReader(r.FormValue("order"))).Decode(&order)
	return order, err
}
```

</td>
<td>

```go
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
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:18: G709: Unsafe deserialization of untrusted data via taint analysis
  (gosec)
```

## gosec-G710

Baseline. Cited by ASVS 3.7.2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "net/http"

// Back redirects to whatever the request says, another site included.
func Back(w http.ResponseWriter, r *http.Request) {
	// codeql[go/unvalidated-url-redirection] vulnerable on purpose, gosec has to flag it
	http.Redirect(w, r, r.URL.Query().Get("next"), http.StatusFound)
}
```

</td>
<td>

```go
package sample

import (
	"net/http"
	"net/url"
)

// Back redirects to a page on this site. The request only names which one.
func Back(w http.ResponseWriter, r *http.Request) {
	http.Redirect(w, r, "/pages/"+url.PathEscape(r.URL.Query().Get("next")), http.StatusFound)
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:8: G710: Open redirect via taint analysis (gosec)
```

## govet

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "fmt"

// Report passes a string where the format wants a number.
func Report(name string) string {
	return fmt.Sprintf("%d items", name)
}
```

</td>
<td>

```go
package sample

import "fmt"

// Report passes what the format asks for.
func Report(count int) string {
	return fmt.Sprintf("%d items", count)
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:7: printf: fmt.Sprintf format %d has arg name of wrong type string
  (govet)
```

## govet-shadow

Strict only. Cited by NUREG/CR-6463 2.4.3.2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "os"

// Size shadows err inside the if.
func Size(path string) (int64, error) {
	info, err := os.Stat(path)
	if err == nil {
		f, err := os.Open(path)
		if err != nil {
			return 0, err
		}
		return info.Size(), f.Close()
	}
	return 0, err
}
```

</td>
<td>

```go
package sample

import "os"

// Size uses a new name inside the if.
func Size(path string) (int64, error) {
	info, err := os.Stat(path)
	if err == nil {
		f, openErr := os.Open(path)
		if openErr != nil {
			return 0, openErr
		}
		return info.Size(), f.Close()
	}
	return 0, err
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:9: shadow: declaration of "err" shadows declaration at line 7 (govet)
```

## ineffassign

Baseline. Cited by P10-10 and JSF AV 115 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "os"

// BothExist drops the first error by overwriting it.
func BothExist(a, b string) error {
	_, err := os.Stat(a)
	_, err = os.Stat(b)
	return err
}
```

</td>
<td>

```go
package sample

import "os"

// BothExist checks each error before the next call.
func BothExist(a, b string) error {
	if _, err := os.Stat(a); err != nil {
		return err
	}
	_, err := os.Stat(b)
	return err
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:7: ineffectual assignment to err (ineffassign)
```

## mnd

Strict only. Cited by JSF AV 151 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Hours multiplies by a bare number.
func Hours(days int) int {
	return days * 24
}
```

</td>
<td>

```go
package sample

const hoursPerDay = 24

// Hours names the number.
func Hours(days int) int {
	return days * hoursPerDay
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:5: Magic number: 24, in <return> detected (mnd)
```

## nilerr

Baseline. Cited by P10-7, JSF AV 115 and DATA-1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "os"

// Exists hides the error it checked.
func Exists(path string) error {
	_, err := os.Stat(path)
	if err != nil {
		return nil
	}
	return nil
}
```

</td>
<td>

```go
package sample

import "os"

// Exists returns the error it checked.
func Exists(path string) error {
	_, err := os.Stat(path)
	if err != nil {
		return err
	}
	return nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:9: error is not nil (line 7) but it returns nil (nilerr)
```

## nolintlint

Baseline. Not from a standard. Mine. A //nolint has to name the linter and say why, so a reviewer can tell what was waved through.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "os"

// Cleanup suppresses errcheck and says nothing about why.
func Cleanup(path string) {
	os.Remove(path) //nolint:errcheck
}
```

</td>
<td>

```go
package sample

import "os"

// Cleanup suppresses errcheck and says why.
func Cleanup(path string) {
	os.Remove(path) //nolint:errcheck // best effort, a leftover temp file is harmless
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:7: directive `//nolint:errcheck` should provide explanation such as
  `//nolint:errcheck // this is why` (nolintlint)
```

## norecursion

Strict only. Cited by P10-1, JSF AV 119 and AUTOSAR A7-5-2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Fact has a base case, so revive passes it. Its stack depth is whatever n is.
func Fact(n int) int {
	if n <= 1 {
		return 1
	}
	return n * Fact(n-1)
}
```

</td>
<td>

```go
package sample

// Fact loops, so its stack use is fixed.
func Fact(n int) int {
	result := 1
	for i := n; i > 1; i-- {
		result *= i
	}
	return result
}

// Worker runs one job, then hands the next to a new goroutine. A goroutine
// starts on its own stack, so this one doesn't grow.
type Worker struct{ jobs chan func() }

// Run does one job and starts itself again for the next.
func (w *Worker) Run() {
	job, ok := <-w.jobs
	if !ok {
		return
	}
	job()
	go w.Run()
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:8: Fact calls itself. Use a loop or an explicit stack (Power of 10 rule
  1) (norecursion)
```

## revive-argument-limit

Baseline. Cited by JSF AV 110 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Sum8 takes eight arguments.
func Sum8(a, b, c, d, e, f, g, h int) int {
	return a + b + c + d + e + f + g + h
}
```

</td>
<td>

```go
package sample

// Sum takes a slice.
func Sum(values []int) int {
	total := 0
	for _, v := range values {
		total += v
	}
	return total
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:4: argument-limit: maximum number of arguments per function exceeded; max
  7 but got 8 (revive)
```

## revive-modifies-parameter

Baseline. Cited by NUREG/CR-6463 2.4.3.2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Clamp reuses its parameter for the result.
func Clamp(n int) int {
	if n < 0 {
		n = 0
	}
	return n
}
```

</td>
<td>

```go
package sample

// Clamp names the result.
func Clamp(n int) int {
	result := n
	if result < 0 {
		result = 0
	}
	return result
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:6: modifies-parameter: parameter 'n' seems to be modified (revive)
```

## revive-unconditional-recursion

Baseline. Cited by P10-1, JSF AV 119 and AUTOSAR A7-5-2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Forever calls itself on every path.
func Forever(n int) int {
	return Forever(n + 1)
}
```

</td>
<td>

```go
package sample

// Countdown stops at zero. A guarded call to itself would pass revive, but
// strict's norecursion flags any self call, so this one loops.
func Countdown(n int) int {
	left := n
	for left > 0 {
		left--
	}
	return left
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:5: unconditional-recursion: unconditional recursive call (revive)
```

## rowserrcheck

Baseline. Not from a standard. Mine, same as bodyclose. `rows.Err()` is the only place an error mid-iteration shows up.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"context"
	"database/sql"
	"errors"
)

// Names never checks rows.Err.
func Names(ctx context.Context, db *sql.DB) (names []string, err error) {
	rows, err := db.QueryContext(ctx, "SELECT name FROM users")
	if err != nil {
		return nil, err
	}
	defer func() {
		err = errors.Join(err, rows.Close())
	}()
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		names = append(names, name)
	}
	return names, nil
}
```

</td>
<td>

```go
package sample

import (
	"context"
	"database/sql"
	"errors"
)

// Names closes the rows and checks rows.Err.
func Names(ctx context.Context, db *sql.DB) (names []string, err error) {
	rows, err := db.QueryContext(ctx, "SELECT name FROM users")
	if err != nil {
		return nil, err
	}
	defer func() {
		err = errors.Join(err, rows.Close())
	}()
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		names = append(names, name)
	}
	return names, rows.Err()
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:11: rows.Err must be checked (rowserrcheck)
```

## ruleguard-noGoto

Baseline. Cited by P10-1 and JSF AV 189 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

// Find jumps back to the top by hand.
func Find(xs []int, want int) int {
	i := 0
top:
	if i < len(xs) {
		if xs[i] == want {
			return i
		}
		i++
		goto top
	}
	return -1
}
```

</td>
<td>

```go
package sample

// Find loops, and the bound is the slice.
func Find(xs []int, want int) int {
	for i, x := range xs {
		if x == want {
			return i
		}
	}
	return -1
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:12: ruleguard: noGoto: use a loop, a labeled break or a return (JSF AV
  189) (gocritic)
```

## sqlclosecheck

Baseline. Not from a standard. Mine, same as bodyclose. Rows and statements left open hold a database connection.

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"context"
	"database/sql"
)

// Names never closes the rows.
func Names(ctx context.Context, db *sql.DB) ([]string, error) {
	rows, err := db.QueryContext(ctx, "SELECT name FROM users")
	if err != nil {
		return nil, err
	}
	var names []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		names = append(names, name)
	}
	return names, rows.Err()
}
```

</td>
<td>

```go
package sample

import (
	"context"
	"database/sql"
	"errors"
)

// Names closes the rows.
func Names(ctx context.Context, db *sql.DB) (names []string, err error) {
	rows, err := db.QueryContext(ctx, "SELECT name FROM users")
	if err != nil {
		return nil, err
	}
	defer func() {
		err = errors.Join(err, rows.Close())
	}()
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		names = append(names, name)
	}
	return names, rows.Err()
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:10: Rows/Stmt/NamedStmt was not closed (sqlclosecheck)
```

## staticcheck

Baseline. Cited by P10-7, P10-10 and AUTOSAR A0-1-2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "strings"

// Shout throws away the upper-cased string.
func Shout(s string) string {
	strings.ToUpper(s)
	return s
}
```

</td>
<td>

```go
package sample

import "strings"

// Shout returns the upper-cased string.
func Shout(s string) string {
	return strings.ToUpper(s)
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:7: SA4017: ToUpper doesn't have side effects and its return value is
  ignored (staticcheck)
```

## unused

Baseline. Cited by P10-10 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

func helper() int {
	return 1
}

// Answer doesn't call helper, so nothing does.
func Answer() int {
	return 2
}
```

</td>
<td>

```go
package sample

func helper() int {
	return 1
}

// Answer calls helper.
func Answer() int {
	return helper() + 1
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:3: func helper is unused (unused)
```

## gosec-G404

Gaming layer, at either rigor. Cited by RNG-1 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "math/rand/v2"

const sides = 6

// Roll draws from math/rand, which makes no promise of unpredictability.
func Roll() int {
	return rand.IntN(sides) + 1
}
```

</td>
<td>

```go
package sample

import (
	"crypto/rand"
	"math/big"
)

const sides = 6

// Roll draws from the OS CSPRNG, without bias.
func Roll() (int64, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(sides))
	if err != nil {
		return 0, err
	}
	return n.Int64() + 1, nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:9: G404: Use of weak random number generator (math/rand or math/rand/v2
  instead of crypto/rand) (gosec)
```

## ruleguard-noModuloBias

Gaming layer, at either rigor. Cited by RNG-2 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import (
	"crypto/rand"
	"encoding/binary"
	"math/bits"
)

// Deal takes strong bits and then biases them with %. The first cards come up
// more often unless len(deck) divides 2^32.
func Deal(deck []string) string {
	var b [4]byte
	_, _ = rand.Read(b[:])
	return deck[int(binary.BigEndian.Uint32(b[:]))%len(deck)]
}

// Scale is multiply-shift without rejection. Same bias as %.
func Scale(n uint32) uint32 {
	var b [4]byte
	_, _ = rand.Read(b[:])
	return uint32((uint64(binary.BigEndian.Uint32(b[:])) * uint64(n)) >> 32)
}

// Scale64 is the 64-bit multiply-shift.
func Scale64(n uint64) uint64 {
	var b [8]byte
	_, _ = rand.Read(b[:])
	hi, _ := bits.Mul64(binary.BigEndian.Uint64(b[:]), n)
	return hi
}
```

</td>
<td>

```go
package sample

import (
	"crypto/rand"
	"encoding/binary"
	"math/big"
)

const (
	sides    = 6
	wordSize = 4
)

// Roll draws from the OS CSPRNG, without bias.
func Roll() (int64, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(sides))
	if err != nil {
		return 0, err
	}
	return n.Int64() + 1, nil
}

// HeaderLen decodes a length counted in 4-byte words. A * on decoded bits is
// protocol math, not a range.
func HeaderLen(hdr []byte) uint32 {
	return binary.BigEndian.Uint32(hdr) * wordSize
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:14: ruleguard: noModuloBias: biased unless n divides the range, use
  crypto/rand.Int (25 CFR 547.14(f)) (gocritic)
bad.go:21: ruleguard: noModuloBias: biased unless n divides the range, use
  crypto/rand.Int (25 CFR 547.14(f)) (gocritic)
bad.go:28: ruleguard: noModuloBias: biased unless n divides the range, use
  crypto/rand.Int (25 CFR 547.14(f)) (gocritic)
```

## ruleguard-noWeakRandom

Gaming layer, at either rigor. Cited by RNG-1 and RNG-3 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "math/rand"

const sides = 6

// Roll builds its own math/rand source, which G404 doesn't look at.
func Roll(seed int64) int64 {
	return rand.NewSource(seed).Int63()%sides + 1
}
```

</td>
<td>

```go
package sample

import (
	"crypto/rand"
	"math/big"
)

const sides = 6

// Roll draws from the OS CSPRNG, without bias.
func Roll() (int64, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(sides))
	if err != nil {
		return 0, err
	}
	return n.Int64() + 1, nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:9: ruleguard: noWeakRandom: a math/rand source isn't cryptographically
  strong, use crypto/rand (GLI-19 §5.3.1) (gocritic)
```

## ruleguard-noWeakRandomV2

Gaming layer, at either rigor. Cited by RNG-1 and RNG-3 in [applicability](../applicability.md).

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

```go
package sample

import "math/rand/v2"

const sides = 6

// Roll seeds ChaCha8 itself, so anyone with the seed knows every roll.
func Roll(seed [32]byte) uint64 {
	return rand.NewChaCha8(seed).Uint64()%sides + 1
}
```

</td>
<td>

```go
package sample

import (
	"crypto/rand"
	"math/big"
)

const sides = 6

// Roll draws from the OS CSPRNG, without bias.
func Roll() (int64, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(sides))
	if err != nil {
		return 0, err
	}
	return n.Int64() + 1, nil
}
```

</td>
</tr>
</table>

golangci-lint says:

```text
bad.go:9: ruleguard: noWeakRandomV2: a seeded source is as predictable as its
  seed, use crypto/rand (GLI-19 §5.3.1) (gocritic)
```
