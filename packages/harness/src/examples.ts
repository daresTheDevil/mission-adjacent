/**
 * Renders a page of examples per stack from the samples CI already checks:
 * the bad code, what the tool said about it, and the good code. The messages
 * come from running the tool, so a page can't claim more than the tool does.
 */
import type { Rigor, Table, Tool } from './applicability.js';
import { toolRuleId } from './applicability.js';

export interface Finding {
  /** 1-based. */
  readonly line: number;
  readonly message: string;
}

export interface Example {
  /** The sample folder, which is the rule name. */
  readonly rule: string;
  /** The lowest rigor it fired at. */
  readonly rigor: Rigor;
  readonly bad: string;
  /** What the tool reported on the bad sample for this rule. */
  readonly findings: readonly Finding[];
  readonly good: string | undefined;
  /** Which standard cites it, or why it ships without one. */
  readonly why: string;
}

export interface Page {
  readonly title: string;
  /** The samples folder, for the generated-file comment. */
  readonly source: string;
  readonly intro: string;
  readonly tool: Tool;
  /** Code fence language. */
  readonly lang: string;
  /** Sample file extension, with the dot. */
  readonly ext: string;
  readonly examples: readonly Example[];
}

function joinAnd(items: readonly string[]): string {
  if (items.length <= 1) {
    return items.join('');
  }
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`;
}

/** Throws when neither a row nor a reason covers the rule. check:applicability fails on that first. */
export function citation(table: Table, tool: Tool, rule: string): string {
  const cited = table.rows.filter((row) =>
    [row.typescript, row.postgres, row.go, row.python].some((verdict) =>
      verdict?.enforcedBy.some((e) => 'tool' in e && e.tool === tool && e.rule === rule),
    ),
  );
  if (cited.length > 0) {
    return `Cited by ${joinAnd(cited.map((row) => row.id))} in [applicability](../applicability.md).`;
  }
  const id = toolRuleId(tool, rule);
  const reason = table.notFromAStandard[id];
  if (reason === undefined) {
    throw new Error(`${id} has no applicability row and no reason it has none`);
  }
  return `Not from a standard. ${reason}`;
}

/** GitHub's heading anchor for the plain names used here. */
function anchor(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z0-9 -]/g, '').replaceAll(' ', '-');
}

function fence(lang: string, code: string): string[] {
  if (code.includes('```')) {
    throw new Error('a sample contains ``` and would break the page');
  }
  return [`\`\`\`${lang}`, code.trimEnd(), '```'];
}

function renderExample(page: Page, example: Example): string[] {
  if (example.findings.length === 0) {
    throw new Error(`${example.rule}: the bad sample fired nothing`);
  }
  const rigor = example.rigor === 'baseline' ? 'Baseline.' : 'Strict only.';
  const said = example.findings.map((f) => `bad${page.ext}:${String(f.line)}: ${f.message}`).join('\n');
  const lines = [
    '',
    `## ${example.rule}`,
    '',
    `${rigor} ${example.why}`,
    '',
    'Fails:',
    '',
    ...fence(page.lang, example.bad),
    '',
    `${page.tool} says:`,
    '',
    ...fence('text', said),
  ];
  if (example.good !== undefined) {
    lines.push('', 'Passes:', '', ...fence(page.lang, example.good));
  }
  return lines;
}

export function renderPage(page: Page): string {
  const lines = [
    `# ${page.title}`,
    '',
    `<!-- Generated from ${page.source}. Edit a sample, then run \`pnpm --filter harness examples\`. -->`,
    '',
    page.intro,
    '',
    ...page.examples.map((example) => `- [${example.rule}](#${anchor(example.rule)})`),
    ...page.examples.flatMap((example) => renderExample(page, example)),
  ];
  return `${lines.join('\n')}\n`;
}
