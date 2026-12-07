// Copyright (c) 2026 David Kay
// SPDX-License-Identifier: MIT
// https://github.com/daresTheDevil/mission-adjacent/blob/main/LICENSE

//go:build ruleguard

// mission-adjacent ruleguard rules, gaming layer
// What gosec G404 can't say about the outcome RNG. Same format as rules.go.
// These rules can't tell outcome code from other code, or see a PRNG from another
// module. Review covers the rest.
package gorules

import "github.com/quasilyte/go-ruleguard/dsl"

// GLI-19 §5.3.1. G404 flags math/rand's functions and rand.New, but not a
// source built and used by hand.
func noWeakRandom(m dsl.Matcher) {
	m.Import("math/rand")
	m.Match(`rand.NewSource($*_)`).
		Report(`noWeakRandom: a math/rand source isn't cryptographically strong, use crypto/rand (GLI-19 §5.3.1)`)
}

// Same for math/rand/v2. ChaCha8 is strong, but the caller picks its seed.
func noWeakRandomV2(m dsl.Matcher) {
	m.Import("math/rand/v2")
	m.Match(`rand.NewChaCha8($*_)`, `rand.NewPCG($*_)`).
		Report(`noWeakRandomV2: a seeded source is as predictable as its seed, use crypto/rand (GLI-19 §5.3.1)`)
}

// 25 CFR 547.14(f). Catches binary.*.Uint{16,32,64}(b) % n, with or without an
// integer conversion around the bits, 32-bit multiply-shift (>> 32), and
// bits.Mul64. Only in one expression. Bits that go through a variable get past it.
func noModuloBias(m dsl.Matcher) {
	m.Import("encoding/binary")
	m.Import("math/bits")
	m.Match(
		`binary.$_.Uint64($_) % $_`, `binary.$_.Uint32($_) % $_`, `binary.$_.Uint16($_) % $_`,
		`bits.Mul64(binary.$_.Uint64($_), $_)`, `bits.Mul64($_, binary.$_.Uint64($_))`,
	).
		Report(`noModuloBias: biased unless n divides the range, use crypto/rand.Int (25 CFR 547.14(f))`)
	m.Match(
		`$conv(binary.$_.Uint64($_)) % $_`, `$conv(binary.$_.Uint32($_)) % $_`, `$conv(binary.$_.Uint16($_)) % $_`,
		`($conv(binary.$_.Uint32($_)) * $_) >> 32`, `$conv(binary.$_.Uint32($_)) * $_ >> 32`,
		`($_ * $conv(binary.$_.Uint32($_))) >> 32`, `$_ * $conv(binary.$_.Uint32($_)) >> 32`,
	).Where(m["conv"].Text.Matches(`^u?int(64|32)?$`)).
		Report(`noModuloBias: biased unless n divides the range, use crypto/rand.Int (25 CFR 547.14(f))`)
}
