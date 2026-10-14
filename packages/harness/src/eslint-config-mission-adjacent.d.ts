/**
 * The config package is checked JavaScript with no .d.ts of its own. This is
 * enough shape for the harness to import it.
 */
declare module 'eslint-config-mission-adjacent' {
  import type { Linter } from 'eslint';
  /** Recommended, strict-type-checked, the core rules and every plugin rule. */
  const config: Linter.Config[];
  /** The plugin rules that work on syntax alone. */
  export const spine: Linter.Config[];
  /** Rules that are right and will bury an existing codebase. */
  export const loud: Linter.Config[];
  export default config;
}
