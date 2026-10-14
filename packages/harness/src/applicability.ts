/**
 * The standards-to-TypeScript table: what each cited safety rule says, whether
 * it applies to TypeScript, and what in this repo enforces it.
 *
 * `docs/applicability.json` is the source. This checks it against the real
 * plugin and config, so a row can't claim a rule that doesn't exist or isn't
 * on, and renders `docs/applicability.md` from it.
 */
import type { Linter } from 'eslint';

export type Applies = 'yes' | 'partial' | 'no';
/**
 * Why the rule exists: the engine gets it wrong or leaves it unspecified, it
 * depends on the platform, it's about code quality, or people misread the code.
 */
export type Rationale = 'runtime' | 'env' | 'quality' | 'confusion';
export type ConfigExport = 'spine' | 'default' | 'loud';

export type Enforcement =
  | { readonly lint: string; readonly in: ConfigExport; readonly note?: string }
  | { readonly preset: string; readonly in: ConfigExport }
  | { readonly tsc: string }
  /** A rung below lint. Nothing in the config checks it. */
  | { readonly rung: 'property-test' | 'static-analysis' | 'review' };

/** One language's verdict. */
export interface LanguageVerdict {
  readonly applies: Applies;
  readonly why: string;
  readonly enforcedBy: readonly Enforcement[];
  /** True when the check catches the obvious cases and can't prove the property. */
  readonly proxy: boolean;
}

export interface Row {
  readonly id: string;
  /** A key into `Table.sources`. */
  readonly source: string;
  /** Section or page in the source document. */
  readonly location: string;
  readonly summary: string;
  readonly rationale: readonly Rationale[];
  readonly typescript: LanguageVerdict;
}

export interface Table {
  /** Source name to a link anyone can read. */
  readonly sources: Readonly<Record<string, string>>;
  readonly rows: readonly Row[];
  /** Plugin rules no standard backs, and why they ship anyway. */
  readonly notFromAStandard: Readonly<Record<string, string>>;
}

/** Rule severities as ESLint resolves them for an ordinary `.ts` source file. */
export type ResolvedRules = Readonly<Record<string, Linter.RuleEntry | undefined>>;

export type Configs = Readonly<Record<ConfigExport, ResolvedRules>>;

export function isOn(rules: ResolvedRules, rule: string): boolean {
  const setting = rules[rule];
  const level = Array.isArray(setting) ? setting[0] : setting;
  return level !== undefined && level !== 'off' && level !== 0;
}

/** Every way the table disagrees with the code. Empty means it's accurate. */
export function problems(table: Table, pluginRules: readonly string[], configs: Configs): string[] {
  const found: string[] = [];
  const mentioned = new Set<string>();
  for (const row of table.rows) {
    if (table.sources[row.source] === undefined) {
      found.push(`${row.id}: source "${row.source}" has no link in sources`);
    }
    for (const enforcement of row.typescript.enforcedBy) {
      if (!('lint' in enforcement)) {
        continue;
      }
      mentioned.add(enforcement.lint);
      // The JSON isn't validated, so `in` can be any string.
      const config = configs[enforcement.in] as ResolvedRules | undefined;
      if (config === undefined) {
        found.push(`${row.id}: "${enforcement.in}" isn't an export. Use spine, default or loud`);
      } else if (!isOn(config, enforcement.lint)) {
        found.push(`${row.id}: ${enforcement.lint} isn't on in the ${enforcement.in} export`);
      }
    }
  }
  for (const rule of pluginRules) {
    const id = `mission-adjacent/${rule}`;
    if (mentioned.has(id) && table.notFromAStandard[id] !== undefined) {
      found.push(`${id} has rows and is also listed as not from a standard`);
    }
    if (!mentioned.has(id) && table.notFromAStandard[id] === undefined) {
      found.push(`mission-adjacent/${rule} isn't in any row`);
    }
  }
  return found;
}

function describe(enforcement: Enforcement): string {
  if ('lint' in enforcement) {
    const note = enforcement.note === undefined ? '' : `, ${enforcement.note}`;
    return `\`${enforcement.lint}\` (${enforcement.in}${note})`;
  }
  if ('preset' in enforcement) {
    return `typescript-eslint \`${enforcement.preset}\` (${enforcement.in})`;
  }
  if ('tsc' in enforcement) {
    return `tsc: ${enforcement.tsc}`;
  }
  return enforcement.rung;
}

function cell(text: string): string {
  return text.replaceAll('|', '\\|').replaceAll('\n', ' ');
}

const APPLIES: Record<Applies, string> = { yes: 'Yes', partial: 'Partly', no: 'No' };

function renderRow(row: Row): string {
  const ts = row.typescript;
  const unchecked = ts.enforcedBy.length === 0;
  const enforced = unchecked ? 'nothing' : ts.enforcedBy.map(describe).join('<br>');
  const check = unchecked ? 'none' : ts.proxy ? 'proxy' : 'exact';
  return `| ${row.id} | ${cell(row.location)} | ${cell(row.summary)} | ${row.rationale.join(', ')} | ${APPLIES[ts.applies]}. ${cell(ts.why)} | ${cell(enforced)} | ${check} |`;
}

export function render(table: Table): string {
  const lines = [
    '# Applicability',
    '',
    '<!-- Generated from applicability.json. Edit that, then run `pnpm --filter harness applicability`. -->',
    '',
    'Each rule this project cites, what it says, whether it applies to TypeScript, and what in this repo enforces it. Every row was checked against the source text. The harness fails CI if a row names a rule that is off or missing, or if a plugin rule has no row.',
    '',
    'Kind is why the rule exists: `runtime` (the engine gets it wrong or leaves it unspecified), `env` (depends on the engine or platform), `quality`, or `confusion` (people misread it). Check is `exact` when the enforcement proves the property, `proxy` when it catches the obvious cases and nothing else, and `none` when nothing enforces it.',
    '',
    'The layout follows MISRA C:2025 Addendum 6 and MISRust, which do this for Rust. There are no MISRA rows, because the MISRA rule text is paid and this project only cites what anyone can read.',
  ];
  const sources = [...new Set(table.rows.map((row) => row.source))];
  for (const source of sources) {
    lines.push(
      '',
      `## [${source}](${table.sources[source] ?? ''})`,
      '',
      '| Rule | Where | What it says | Kind | Applies to TypeScript | Enforced by | Check |',
      '|---|---|---|---|---|---|---|',
      ...table.rows.filter((row) => row.source === source).map(renderRow),
    );
  }
  const unsourced = Object.entries(table.notFromAStandard);
  if (unsourced.length > 0) {
    lines.push('', '## Not from any standard', '');
    for (const [rule, why] of unsourced) {
      lines.push(`- \`${rule}\`: ${why}`);
    }
  }
  return `${lines.join('\n')}\n`;
}
