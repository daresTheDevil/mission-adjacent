/**
 * Renders a page of examples per stack from the samples CI already checks:
 * the bad code, what the tool said about it, and the good code. The messages
 * come from running the tool, so a page can't claim more than the tool does.
 */
import type { Layer, Rigor, Table, Tool } from './applicability.js';
import { toolRuleId } from './applicability.js';

export interface Finding {
  /** 1-based. */
  readonly line: number;
  readonly message: string;
}

export interface Example {
  /** The sample folder, which is the rule name. */
  readonly rule: string;
  /** The lowest rigor it fired at, or the layer that turns it on. */
  readonly rigor: Rigor | Layer;
  /** The bad sample's file name, like `bad.go`. PowerShell has `.ps1` and `.psm1`. */
  readonly file: string;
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
    [row.typescript, row.postgres, row.go, row.powershell, row.python].some((verdict) =>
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

/** Bad and good in two columns. GitHub needs the blank lines to render code in a cell. */
function sideBySide(lang: string, bad: string, good: string): string[] {
  return [
    '<table>',
    '<tr><th>Fails</th><th>Passes</th></tr>',
    '<tr>',
    '<td>',
    '',
    ...fence(lang, bad),
    '',
    '</td>',
    '<td>',
    '',
    ...fence(lang, good),
    '',
    '</td>',
    '</tr>',
    '</table>',
  ];
}

const WIDTH = 80;

/** Word-wraps one finding, since a code block won't. Later lines are indented two spaces. */
function wrap(text: string): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    const next = current === '' ? word : `${current} ${word}`;
    if (next.length > WIDTH && current.trim() !== '') {
      lines.push(current);
      current = `  ${word}`;
    } else {
      current = next;
    }
  }
  return [...lines, current];
}

function renderExample(page: Page, example: Example): string[] {
  if (example.findings.length === 0) {
    throw new Error(`${example.rule}: the bad sample fired nothing`);
  }
  const rigor = { baseline: 'Baseline.', strict: 'Strict only.', gaming: 'Gaming layer, at either rigor.' }[example.rigor];
  const said = example.findings
    .flatMap((f) => wrap(`${example.file}:${String(f.line)}: ${f.message}`))
    .join('\n');
  const code =
    example.good === undefined
      ? ['Fails:', '', ...fence(page.lang, example.bad)]
      : sideBySide(page.lang, example.bad, example.good);
  return [
    '',
    `## ${example.rule}`,
    '',
    `${rigor} ${example.why}`,
    '',
    ...code,
    '',
    `${page.tool} says:`,
    '',
    ...fence('text', said),
  ];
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
