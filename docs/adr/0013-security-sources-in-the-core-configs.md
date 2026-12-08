# 0013. Security sources sit beside the safety ones, in the core configs

Date: 2026-12-08
Status: accepted
Enforceability: static-lint (`check:applicability` and `verify:go`), review (the ASVS mapping)

## Context

Every source so far is a safety standard, the PostgreSQL manual or an industry's rules. None of them covers attacks. The Go configs ran gosec with four rules, G109, G115, G602 and G103, because a safety standard backs those. A Go service got nothing for SQL built from strings, command injection or a pasted API key.

gosec v2.29.0, the version golangci-lint v2.15.0 pins, has those rules. G201 and G202 match SQL built with a format string or `+`. G701 to G710 follow untrusted data from a request, URL, env var or reader to a sink. G101 looks for credentials in the source. Each maps to a CWE in gosec's `issue/issue.go`.

I ran golangci-lint v2.15.0 with only these rules on miniflux `c3e50f8`, gotify v3.2.0 `f9b1bc6` and listmonk `185b0a6`, about 144k lines of Go. G101 found 23, none real, 16 of them fake credentials in tests. G201 and G202 found 4, all in miniflux's query builders. Each is SQL really built from strings, which is the shape those rules are for. The hits don't say whether any of it can be injected. G701 to G710 found 4, none real.

They cost nothing I could measure. With gosec as the only linter, adding G201, G202 and G701 to G710 to G109, G115 and G602 moved the median wall time by 0.1s or less: miniflux 1.2s, gotify 1.2s, listmonk 0.9s. Three runs each on a 16-core M4 Max, a fresh golangci-lint cache every run, the Go build cache warm. I didn't measure a module with a big dependency tree, where the call graph gosec builds is bigger.

OWASP ASVS 5.0.0 is free to read and numbers its requirements, so a row can cite one by ID the way the safety rows cite a page. It's CC BY-SA 4.0.

## Decision

- Security sources go in the core configs, not a layer. [0011](0011-industry-rules-go-in-opt-in-layers.md) layers are for rules that only matter in one industry. SQL injection matters everywhere.
- Rows cite OWASP ASVS 5.0.0 by requirement ID, one row per requirement. The CWE ID and its rank in the 2025 CWE Top 25 go in the row's why. Both sources get an entry in `sources`.
- ASVS summaries are paraphrased, not copied.
- A new rationale, `security`: someone can attack it. None of `runtime`, `env`, `quality` or `confusion` says why these rules exist.
- Every row is a proxy. gosec spots shapes and known source-to-sink flows. It can't prove a query or a path is safe.
- Baseline takes a rule when it passes two tests. It catches a wrong result, per [0010](0010-every-stack-copied-in-with-a-rigor.md), here code an attacker can steer. And it's quiet enough on the noise run that nobody switches it off. G201, G202 and G701 to G710 pass both, with 8 hits in 144k lines. G101 passes the first and fails the second at 0 for 23, so it's strict only, and it skips `_test.go`.
- Where ASVS has no exact requirement, the row takes the nearest and says so. Open redirect cites 3.7.2, redirects only to an allowlist. SMTP injection cites 1.3.11, which doesn't mention headers.

## Alternatives

- A `security` layer. Rejected. A layer is opt-in, and the repos that skip it are the ones that need it. It also breaks 0011's rule for what earns a layer.
- Cite CWE only. Rejected. CWE catalogs weaknesses. ASVS says what to verify, and at which level.
- Cite the OWASP Top 10. Rejected. Ten categories, too coarse to tie one rule to one row.
- Turn on all of gosec. Rejected. G104 and G304 overlap what errcheck and G703 already do, and the rest weren't checked for noise. They can come in later, the same way.

## Consequences

- The README's "Where the rules come from" stops being safety only.
- `applicability.json` has rows with a Go verdict and no TypeScript one. TypeScript and Postgres security rules are separate work.
- gosec's taint rules each have their own sources, sinks and sanitizers, and they change between versions. A gosec bump gets the same check as any other rule: `verify:go` fails if a sample stops firing or a good one starts.
- G101 is a proxy for a secret scanner. It doesn't replace one.
