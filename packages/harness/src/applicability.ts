/**
 * The standards table: what each cited rule says, whether it applies to each
 * stack, and what in this repo enforces it there.
 *
 * `docs/applicability.json` is the source. This checks it against the real
 * plugin and config, so a row can't claim a rule that doesn't exist or isn't
 * on, and renders `docs/applicability.md` from it.
 */
import type { Linter } from 'eslint';

export type Applies = 'yes' | 'partial' | 'no';
/**
 * Why the rule exists: the engine gets it wrong or leaves it unspecified, it
 * depends on the platform, it's about code quality, people misread the code,
 * or someone can attack it.
 */
export type Rationale = (typeof RATIONALES)[number];

const RATIONALES = ['runtime', 'env', 'quality', 'confusion', 'security'] as const;
export type CoreExport = 'spine' | 'default' | 'loud';
/** An opt-in industry layer. Its TypeScript export is spread after the core ones. */
export type Layer = 'gaming';
export type ConfigExport = CoreExport | Layer;

const CORE_EXPORTS: readonly CoreExport[] = ['spine', 'default', 'loud'];
const LAYERS: readonly Layer[] = ['gaming'];
const LAYER_NAMES: Record<Layer, string> = { gaming: 'Gaming' };

export type Stack = 'typescript' | 'postgres' | 'go' | 'powershell' | 'python';
export type OtherStack = Exclude<Stack, 'typescript'>;
export type Tool = 'squawk' | 'sqlc-vet' | 'golangci-lint' | 'psscriptanalyzer' | 'ruff' | 'pyright';
export type Rigor = 'baseline' | 'strict';

const STACKS: readonly Stack[] = ['typescript', 'postgres', 'go', 'powershell', 'python'];

const STACK_NAMES: Record<Stack, string> = {
  typescript: 'TypeScript',
  postgres: 'Postgres',
  go: 'Go',
  powershell: 'PowerShell',
  python: 'Python',
};

const TOOLS: Record<OtherStack, readonly Tool[]> = {
  postgres: ['squawk', 'sqlc-vet'],
  go: ['golangci-lint'],
  powershell: ['psscriptanalyzer'],
  python: ['ruff', 'pyright'],
};

/** A rule in another stack's tool, on at one rigor, or only with a layer. */
export interface ToolEnforcement {
  readonly tool: Tool;
  readonly rule: string;
  readonly in: Rigor | Layer;
  readonly note?: string;
}

export type Enforcement =
  | { readonly lint: string; readonly in: ConfigExport; readonly note?: string }
  | { readonly preset: string; readonly in: ConfigExport }
  | { readonly tsc: string }
  | ToolEnforcement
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
  /** Set when the row only applies to repos installed with that layer. */
  readonly layer?: Layer;
  readonly typescript?: LanguageVerdict;
  readonly postgres?: LanguageVerdict;
  readonly go?: LanguageVerdict;
  readonly powershell?: LanguageVerdict;
  readonly python?: LanguageVerdict;
}

export interface Table {
  /** Source name to a link anyone can read. */
  readonly sources: Readonly<Record<string, string>>;
  readonly rows: readonly Row[];
  /**
   * Rules no standard backs, and why they ship anyway. Plugin rules as
   * `mission-adjacent/<rule>`, tool rules as `<tool>/<rule>`.
   */
  readonly notFromAStandard: Readonly<Record<string, string>>;
}

/** Rule severities as ESLint resolves them for an ordinary `.ts` source file. */
export type ResolvedRules = Readonly<Record<string, Linter.RuleEntry | undefined>>;

/** The core exports always exist. A layer's export is missing until it's built. */
export type Configs = Readonly<Record<CoreExport, ResolvedRules>> &
  Readonly<Partial<Record<Layer, ResolvedRules>>>;

/**
 * Whether `rule` is on at a rigor in one stack's shipped config. For a layer,
 * whether it's on with the layer and off without it.
 */
export type ToolResolver = (tool: Tool, rule: string, at: Rigor | Layer) => boolean;

/** What one stack's shipped config runs. */
export interface StackResolver {
  readonly isOn: ToolResolver;
  /** Every rule strict runs, with every layer on, as `<tool>/<rule>`. Each needs a row or a reason it has none. */
  readonly strict: readonly string[];
}

/** One per stack that has a config. A stack without one can't name tool rules yet. */
export type Resolvers = Readonly<Partial<Record<OtherStack, StackResolver>>>;

export function toolRuleId(tool: Tool, rule: string): string {
  return `${tool}/${rule}`;
}

/** The stacks a row has a verdict for, in table order. */
function verdicts(row: Row): [Stack, LanguageVerdict][] {
  return STACKS.flatMap((stack) => {
    const verdict = row[stack];
    return verdict === undefined ? [] : [[stack, verdict] as [Stack, LanguageVerdict]];
  });
}

export function isOn(rules: ResolvedRules, rule: string): boolean {
  const setting = rules[rule];
  const level = Array.isArray(setting) ? setting[0] : setting;
  return level !== undefined && level !== 'off' && level !== 0;
}

function isRationale(name: string): name is Rationale {
  return (RATIONALES as readonly string[]).includes(name);
}

function isLayer(name: string): name is Layer {
  return (LAYERS as readonly string[]).includes(name);
}

/** A rule claimed for a layer's export: only from that layer's rows, never one core already runs. */
function layerProblems(row: Row, rule: string, layer: Layer, configs: Configs): string[] {
  const found: string[] = [];
  if (row.layer !== layer) {
    found.push(`${row.id}: only a ${layer} row can name the ${layer} export`);
  }
  const core = CORE_EXPORTS.find((name) => isOn(configs[name], rule));
  if (core !== undefined) {
    found.push(`${row.id}: ${rule} is on in the ${core} export, so the ${layer} layer can't claim it`);
  }
  const config = configs[layer];
  if (config === undefined) {
    found.push(`${row.id}: there's no ${layer} export yet`);
  } else if (!isOn(config, rule)) {
    found.push(`${row.id}: ${rule} isn't on in the ${layer} export`);
  }
  return found;
}

function typescriptProblems(
  row: Row,
  verdict: LanguageVerdict,
  configs: Configs,
  mentioned: Set<string>,
): string[] {
  const id = row.id;
  const found: string[] = [];
  for (const enforcement of verdict.enforcedBy) {
    if ('tool' in enforcement) {
      found.push(`${id}: ${enforcement.tool} isn't a typescript tool`);
      continue;
    }
    if (!('lint' in enforcement)) {
      continue;
    }
    mentioned.add(enforcement.lint);
    if (isLayer(enforcement.in)) {
      found.push(...layerProblems(row, enforcement.lint, enforcement.in, configs));
      continue;
    }
    // The JSON isn't validated, so `in` can be any string.
    const config = configs[enforcement.in] as ResolvedRules | undefined;
    if (config === undefined) {
      found.push(`${id}: "${enforcement.in}" isn't an export. Use spine, default, loud or a layer`);
    } else if (!isOn(config, enforcement.lint)) {
      found.push(`${id}: ${enforcement.lint} isn't on in the ${enforcement.in} export`);
    }
  }
  return found;
}

function toolProblems(
  row: Row,
  stack: OtherStack,
  verdict: LanguageVerdict,
  resolvers: Resolvers,
  mentioned: Set<string>,
): string[] {
  const id = row.id;
  const found: string[] = [];
  for (const enforcement of verdict.enforcedBy) {
    if ('rung' in enforcement) {
      continue;
    }
    if (!('tool' in enforcement)) {
      found.push(`${id}: ${stack} can only name a tool rule or a rung`);
      continue;
    }
    if (isLayer(enforcement.in) && row.layer !== enforcement.in) {
      found.push(`${id}: only a ${enforcement.in} row can name the ${enforcement.in} layer`);
      continue;
    }
    if (!TOOLS[stack].includes(enforcement.tool)) {
      found.push(`${id}: ${enforcement.tool} isn't a ${stack} tool`);
      continue;
    }
    mentioned.add(toolRuleId(enforcement.tool, enforcement.rule));
    const resolver = resolvers[stack];
    if (resolver === undefined) {
      found.push(`${id}: ${stack} has no config to check against`);
    } else if (!resolver.isOn(enforcement.tool, enforcement.rule, enforcement.in)) {
      found.push(`${id}: ${enforcement.tool} ${enforcement.rule} isn't on in ${stack} ${enforcement.in}`);
    }
  }
  return found;
}

/** Every way the table disagrees with the code. Empty means it's accurate. */
export function problems(
  table: Table,
  pluginRules: readonly string[],
  configs: Configs,
  resolvers: Resolvers,
): string[] {
  const found: string[] = [];
  const mentioned = new Set<string>();
  for (const row of table.rows) {
    if (table.sources[row.source] === undefined) {
      found.push(`${row.id}: source "${row.source}" has no link in sources`);
    }
    // Not validated either, so a misspelled layer or rationale gets here as a plain string.
    if (row.layer !== undefined && !isLayer(row.layer)) {
      found.push(`${row.id}: ${String(row.layer)} isn't a layer`);
    }
    for (const rationale of row.rationale.filter((name) => !isRationale(name))) {
      found.push(`${row.id}: ${rationale} isn't a rationale`);
    }
    const stacks = verdicts(row);
    if (stacks.length === 0) {
      found.push(`${row.id}: names no stack`);
    }
    if (resolvers.go !== undefined && row.typescript !== undefined && row.go === undefined) {
      found.push(`${row.id}: has a TypeScript verdict and no Go verdict`);
    }
    // PowerShell has no layers, so a layer's rows can't apply to it.
    if (resolvers.powershell !== undefined && row.typescript !== undefined && row.layer === undefined && row.powershell === undefined) {
      found.push(`${row.id}: has a TypeScript verdict and no PowerShell verdict`);
    }
    for (const [stack, verdict] of stacks) {
      found.push(
        ...(stack === 'typescript'
          ? typescriptProblems(row, verdict, configs, mentioned)
          : toolProblems(row, stack, verdict, resolvers, mentioned)),
      );
    }
  }
  const shipped = [
    ...pluginRules.map((rule) => `mission-adjacent/${rule}`),
    ...Object.values(resolvers).flatMap((resolver) => resolver.strict),
  ];
  found.push(...coverageProblems(shipped, mentioned, table.notFromAStandard));
  return found;
}

/** Every shipped rule has rows or a reason it has none, never both, and every reason names a shipped rule. */
function coverageProblems(
  shipped: readonly string[],
  mentioned: Set<string>,
  notFromAStandard: Table['notFromAStandard'],
): string[] {
  const found: string[] = [];
  for (const id of shipped) {
    const listed = notFromAStandard[id] !== undefined;
    if (mentioned.has(id) && listed) {
      found.push(`${id} has rows and is also listed as not from a standard`);
    }
    if (!mentioned.has(id) && !listed) {
      found.push(`${id} isn't in any row`);
    }
  }
  for (const id of Object.keys(notFromAStandard)) {
    if (!shipped.includes(id)) {
      found.push(`${id} is listed as not from a standard, but nothing here runs it`);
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
  if ('tool' in enforcement) {
    const note = enforcement.note === undefined ? '' : `, ${enforcement.note}`;
    return `${enforcement.tool} \`${enforcement.rule}\` (${enforcement.in}${note})`;
  }
  return enforcement.rung;
}

function cell(text: string): string {
  return text.replaceAll('|', '\\|').replaceAll('\n', ' ');
}

const APPLIES: Record<Applies, string> = { yes: 'Yes', partial: 'Partly', no: 'No' };

function check(verdict: LanguageVerdict): string {
  if (verdict.enforcedBy.length === 0) {
    return 'none';
  }
  return verdict.proxy ? 'proxy' : 'exact';
}

function renderVerdict(row: Row, stack: Stack, verdict: LanguageVerdict): string {
  const enforced =
    verdict.enforcedBy.length === 0 ? 'nothing' : verdict.enforcedBy.map(describe).join('<br>');
  return `| ${row.id} | ${cell(row.location)} | ${cell(row.summary)} | ${row.rationale.join(', ')} | ${STACK_NAMES[stack]} | ${APPLIES[verdict.applies]}. ${cell(verdict.why)} | ${cell(enforced)} | ${check(verdict)} |`;
}

function renderRow(row: Row): string[] {
  return verdicts(row).map(([stack, verdict]) => renderVerdict(row, stack, verdict));
}

/** One table per source, in first-seen order. */
function renderSources(table: Table, rows: readonly Row[], heading: string): string[] {
  const sources = [...new Set(rows.map((row) => row.source))];
  return sources.flatMap((source) => [
    '',
    `${heading} [${source}](${table.sources[source] ?? ''})`,
    '',
    '| Rule | Where | What it says | Kind | Stack | Applies | Enforced by | Check |',
    '|---|---|---|---|---|---|---|---|',
    ...rows.filter((row) => row.source === source).flatMap(renderRow),
  ]);
}

export function render(table: Table): string {
  const lines = [
    '# Applicability',
    '',
    '<!-- Generated from applicability.json. Edit that, then run `pnpm --filter harness applicability`. -->',
    '',
    'Each rule this project cites, what it says, whether it applies to each stack, and what in this repo enforces it there. A row gets one line per stack it has a verdict for. Every row was checked against the source text. The harness fails CI if a row names a rule that is off or missing, or if a plugin rule or a rule a strict config runs has neither a row nor a reason it has none.',
    '',
    'Kind is why the rule exists: `runtime` (the engine gets it wrong or leaves it unspecified), `env` (depends on the engine or platform), `quality`, `confusion` (people misread it), or `security` (someone can attack it). Check is `exact` when the enforcement proves the property, `proxy` when it catches the obvious cases and nothing else, and `none` when nothing enforces it.',
    '',
    'The layout follows MISRA C:2025 Addendum 6 and MISRust, which do this for Rust. There are no MISRA rows, because the MISRA rule text is paid and this project only cites what anyone can read.',
  ];
  lines.push(...renderSources(table, table.rows.filter((row) => row.layer === undefined), '##'));
  for (const layer of LAYERS) {
    const rows = table.rows.filter((row) => row.layer === layer);
    if (rows.length === 0) {
      continue;
    }
    lines.push(
      '',
      `## ${LAYER_NAMES[layer]} layer`,
      '',
      `Opt-in. These rows apply to a repo installed with \`--layer ${layer}\`, on top of its rigor. A row that names a core rule is already on in every repo.`,
      ...renderSources(table, rows, '###'),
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
