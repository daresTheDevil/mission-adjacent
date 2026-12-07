/**
 * The config package is checked JavaScript with no .d.ts of its own. This is
 * enough shape for the harness to import it.
 */
declare module 'eslint-config-mission-adjacent' {
  import type { Linter } from 'eslint';
  /** Recommended, strict-type-checked, the core rules and every core plugin rule. */
  const config: Linter.Config[];
  /** The six core plugin rules that work on syntax alone. */
  export const spine: Linter.Config[];
  /** Rules that are right and will bury an existing codebase. */
  export const loud: Linter.Config[];
  /** The default's rules for .vue files. Brings no parser. */
  export const vue: Linter.Config[];
  /** Every type-aware rule off, for files no tsconfig includes. No `files`. */
  export const untyped: Linter.Config[];
  /** The gaming layer's rules. Opt-in, spread after the others. No `files`. */
  export const gaming: Linter.Config[];
  export default config;
}
