// Copyright (c) 2026 David Kay
// SPDX-License-Identifier: MIT
// https://github.com/daresTheDevil/mission-adjacent/blob/main/LICENSE

//go:build ruleguard

// mission-adjacent ruleguard rules
// gocritic's ruleguard check runs these. The build tag keeps this file out of
// the build, and a plain folder keeps go mod tidy from dropping the dsl
// requirement. Each message starts with its rule's name, so an issue says
// which function here to read.
package gorules

import "github.com/quasilyte/go-ruleguard/dsl"

// JSF AV 189. Its one exception, breaking out of nested loops, is a labeled
// break in Go.
func noGoto(m dsl.Matcher) {
	m.Match(`goto $_`).Report(`noGoto: use a loop, a labeled break or a return (JSF AV 189)`)
}
