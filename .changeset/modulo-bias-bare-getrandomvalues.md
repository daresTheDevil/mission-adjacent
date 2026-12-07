---
'eslint-plugin-mission-adjacent': patch
'eslint-config-mission-adjacent': patch
---

`no-modulo-bias` now catches a bare `getRandomValues(...)`, imported from `node:crypto`. The doc always said it did. Only `crypto.getRandomValues(...)` was caught.
