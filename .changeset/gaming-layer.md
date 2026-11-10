---
'eslint-plugin-mission-adjacent': minor
'eslint-config-mission-adjacent': minor
---

Add the gaming layer's first rule, `no-weak-random`, and the config's `gaming` export that turns it on. It flags reading `Math.random`, after GLI-19 §5.3.1, Nevada TS1 §1.400(2)(b) and 25 CFR 547.14(c)(1). Off unless you spread `gaming` after the rest.
