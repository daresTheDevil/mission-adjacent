---
'eslint-plugin-mission-adjacent': minor
'eslint-config-mission-adjacent': minor
---

Add the gaming layer: the config's `gaming` export, off unless you spread it after the rest, and two rules in it. `no-weak-random` flags reading `Math.random`, after GLI-19 §5.3.1, Nevada TS1 §1.400(2)(b) and 25 CFR 547.14(c)(1). `no-modulo-bias` flags `%` and multiply-and-floor on random bits, after 25 CFR 547.14(f) and GLI-19 §5.2.3(a).
