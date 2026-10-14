# 0003. Sort rules on two axes: mechanical or judgment, public or private

Date: 2026-06-03
Updated: 2026-10-14
Status: accepted
Enforceability: review (this decides where each rule lives)

## Context

The first sort was a stoplight: red, yellow, green by severity. That ranks how bad a violation is. It doesn't say where a rule should live. Two questions do:

1. Can a tool decide it the same way every time, or does someone have to read for intent?
2. Is it general, or does it give away my own stack and projects?

## Decision

Sort every rule on both:

- Mechanical or judgment: can something on the [0001](0001-push-checks-up-the-ladder.md) ladder decide it?
- Public or private: general, or specific to me?

| | Public | Private |
|---|---|---|
| Mechanical | this plugin and config | my own config, layered on this one |
| Judgment | review, using this repo's docs | review, using my own notes |

This repo is mechanical and public, and nothing else.

## Alternatives

- Sort by severity. Rejected. Severity has nothing to do with who can decide a rule or whether it can be published.
- Sort on mechanical or judgment alone. Not enough. It separates the plugin from review, but not what I can publish from what gives away my stack.

## Consequences

- The published surface is small on purpose ([0004](0004-config-layers-strict-type-checked.md)). Judgment and private rules stay out.
- A new rule gets sorted before it's written. If it turns out to need judgment, it doesn't go in the plugin. If it's specific to me, it doesn't go in the public config.
