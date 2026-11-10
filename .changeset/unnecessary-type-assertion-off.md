---
'eslint-plugin-mission-adjacent': patch
'eslint-config-mission-adjacent': patch
---

Turn off `@typescript-eslint/no-unnecessary-type-assertion`. It calls a cast unnecessary when the cast is what picks a generic's type, like `getQuery(event) as Params`, and its autofix deletes it, which breaks the typecheck.
