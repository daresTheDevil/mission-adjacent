import { describe, expect, it } from 'vitest';

import { problems, render } from '../src/applicability.js';
import type { Configs, LanguageVerdict, Row, Table, ToolResolver } from '../src/applicability.js';

const NO_CONFIGS: Configs = { spine: {}, default: { eqeqeq: 'error' }, loud: {} };

const reviewOnly: LanguageVerdict = { applies: 'yes', why: 'Read it.', enforcedBy: [], proxy: false };

function row(stacks: Partial<Pick<Row, 'typescript' | 'postgres' | 'go' | 'powershell' | 'python'>>): Row {
  return { id: 'X-1', source: 'Src', location: 'p.1', summary: 'Say it.', rationale: ['quality'], ...stacks };
}

function table(...rows: Row[]): Table {
  return { sources: { Src: 'https://example.com' }, rows, notFromAStandard: {} };
}

const squawk = (rule: string): LanguageVerdict => ({
  applies: 'yes',
  why: 'Migrations.',
  enforcedBy: [{ tool: 'squawk', rule, in: 'baseline' }],
  proxy: true,
});

describe('problems', () => {
  it('fails a row that names no stack', () => {
    expect(problems(table(row({})), [], NO_CONFIGS, {})).toEqual(['X-1: names no stack']);
  });

  it('accepts security as a rationale', () => {
    const secure: Row = { ...row({ python: reviewOnly }), rationale: ['security'] };
    expect(problems(table(secure), [], NO_CONFIGS, {})).toEqual([]);
  });

  it('fails a rationale it does not know', () => {
    const odd = { ...row({ python: reviewOnly }), rationale: ['quality', 'hygiene'] } as unknown as Row;
    expect(problems(table(odd), [], NO_CONFIGS, {})).toEqual(["X-1: hygiene isn't a rationale"]);
  });

  it('fails a tool used under the wrong stack', () => {
    expect(problems(table(row({ go: squawk('ban-drop-column') })), [], NO_CONFIGS, {})).toEqual([
      "X-1: squawk isn't a go tool",
    ]);
  });

  it('fails a tool rule for a stack with no config to check against', () => {
    expect(problems(table(row({ postgres: squawk('ban-drop-column') })), [], NO_CONFIGS, {})).toEqual([
      'X-1: postgres has no config to check against',
    ]);
  });

  it('asks the stack resolver whether a tool rule is on', () => {
    const onlyBanDrop: ToolResolver = (_tool, rule) => rule === 'ban-drop-column';
    const resolvers = { postgres: { isOn: onlyBanDrop, strict: [] } };
    expect(problems(table(row({ postgres: squawk('ban-drop-column') })), [], NO_CONFIGS, resolvers)).toEqual([]);
    expect(problems(table(row({ postgres: squawk('ban-char-field') })), [], NO_CONFIGS, resolvers)).toEqual([
      "X-1: squawk ban-char-field isn't on in postgres baseline",
    ]);
  });

  describe('rules a stack runs at strict', () => {
    const resolvers = { postgres: { isOn: () => true, strict: ['squawk/ban-drop-column'] } };

    it('fails one that is in no row', () => {
      expect(problems(table(), [], NO_CONFIGS, resolvers)).toEqual(["squawk/ban-drop-column isn't in any row"]);
    });

    it('passes one a row names', () => {
      expect(problems(table(row({ postgres: squawk('ban-drop-column') })), [], NO_CONFIGS, resolvers)).toEqual([]);
    });

    it('passes one listed as not from a standard', () => {
      const listed = { ...table(), notFromAStandard: { 'squawk/ban-drop-column': 'Mine.' } };
      expect(problems(listed, [], NO_CONFIGS, resolvers)).toEqual([]);
    });

    it('fails one that has a row and is listed as not from a standard', () => {
      const both = {
        ...table(row({ postgres: squawk('ban-drop-column') })),
        notFromAStandard: { 'squawk/ban-drop-column': 'Mine.' },
      };
      expect(problems(both, [], NO_CONFIGS, resolvers)).toEqual([
        'squawk/ban-drop-column has rows and is also listed as not from a standard',
      ]);
    });
  });

  it('fails a not-from-a-standard entry nothing ships', () => {
    const stale = { ...table(), notFromAStandard: { 'squawk/ban-drop-colum': 'Typo.' } };
    expect(problems(stale, [], NO_CONFIGS, {})).toEqual([
      "squawk/ban-drop-colum is listed as not from a standard, but nothing here runs it",
    ]);
  });

  describe('layers', () => {
    const lint = (rule: string, where: 'default' | 'gaming'): LanguageVerdict => ({
      ...reviewOnly,
      enforcedBy: [{ lint: rule, in: where }],
    });
    const gaming = (verdict: LanguageVerdict): Row => ({ ...row({ typescript: verdict }), layer: 'gaming' });
    const withGaming: Configs = { ...NO_CONFIGS, gaming: { 'mission-adjacent/no-weak-random': 'error' } };

    it('fails a layer it does not know', () => {
      const poker = { ...row({ typescript: reviewOnly }), layer: 'poker' } as unknown as Row;
      expect(problems(table(poker), [], NO_CONFIGS, {})).toEqual(["X-1: poker isn't a layer"]);
    });

    it('passes a gaming rule that is on only in the gaming export', () => {
      const ok = gaming(lint('mission-adjacent/no-weak-random', 'gaming'));
      expect(problems(table(ok), [], withGaming, {})).toEqual([]);
    });

    it('fails a gaming rule while there is no gaming export', () => {
      const early = gaming(lint('mission-adjacent/no-weak-random', 'gaming'));
      expect(problems(table(early), [], NO_CONFIGS, {})).toEqual(["X-1: there's no gaming export yet"]);
    });

    it('fails a gaming rule that a core export already runs', () => {
      const leak = gaming(lint('eqeqeq', 'gaming'));
      const configs: Configs = { ...NO_CONFIGS, gaming: { eqeqeq: 'error' } };
      expect(problems(table(leak), [], configs, {})).toEqual([
        "X-1: eqeqeq is on in the default export, so the gaming layer can't claim it",
      ]);
    });

    it('fails the gaming export on a row outside the layer', () => {
      const stray = row({ typescript: lint('mission-adjacent/no-weak-random', 'gaming') });
      expect(problems(table(stray), [], withGaming, {})).toEqual([
        'X-1: only a gaming row can name the gaming export',
      ]);
    });

    it('lets a gaming row point at a rule core already runs', () => {
      expect(problems(table(gaming(lint('eqeqeq', 'default'))), [], NO_CONFIGS, {})).toEqual([]);
    });
  });

  describe('once Go has a config', () => {
    const resolvers = { go: { isOn: () => true, strict: [] } };

    it('fails a row with a TypeScript verdict and no Go verdict, layer or not', () => {
      const layered: Row = { ...row({ typescript: reviewOnly }), id: 'X-2', layer: 'gaming' };
      expect(problems(table(row({ typescript: reviewOnly }), layered), [], NO_CONFIGS, resolvers)).toEqual([
        'X-1: has a TypeScript verdict and no Go verdict',
        'X-2: has a TypeScript verdict and no Go verdict',
      ]);
    });

    it('passes one with both', () => {
      const both = row({ typescript: reviewOnly, go: reviewOnly });
      expect(problems(table(both), [], NO_CONFIGS, resolvers)).toEqual([]);
    });

    it('leaves Postgres-only rows alone', () => {
      expect(problems(table(row({ postgres: reviewOnly })), [], NO_CONFIGS, resolvers)).toEqual([]);
    });

    const g404: LanguageVerdict = {
      ...reviewOnly,
      enforcedBy: [{ tool: 'golangci-lint', rule: 'gosec-G404', in: 'gaming' }],
    };

    it('lets a gaming row name a Go rule the layer turns on', () => {
      const onlyWithLayer = { go: { isOn: (_t: unknown, rule: string, at: string) => at === 'gaming', strict: [] } };
      const layered: Row = { ...row({ go: g404 }), layer: 'gaming' };
      expect(problems(table(layered), [], NO_CONFIGS, onlyWithLayer)).toEqual([]);
      const off = { go: { isOn: () => false, strict: [] } };
      expect(problems(table(layered), [], NO_CONFIGS, off)).toEqual([
        "X-1: golangci-lint gosec-G404 isn't on in go gaming",
      ]);
    });

    it('refuses the gaming layer on a core row', () => {
      expect(problems(table(row({ go: g404 })), [], NO_CONFIGS, resolvers)).toEqual([
        'X-1: only a gaming row can name the gaming layer',
      ]);
    });
  });

  describe('once PowerShell has a config', () => {
    const resolvers = { powershell: { isOn: () => true, strict: [] } };
    const pssa = (rule: string, at: 'baseline' | 'gaming' = 'baseline'): LanguageVerdict => ({
      ...reviewOnly,
      enforcedBy: [{ tool: 'psscriptanalyzer', rule, in: at }],
    });

    it('fails a core row with a TypeScript verdict and no PowerShell verdict', () => {
      expect(problems(table(row({ typescript: reviewOnly })), [], NO_CONFIGS, resolvers)).toEqual([
        'X-1: has a TypeScript verdict and no PowerShell verdict',
      ]);
    });

    it('leaves a layer row alone, since PowerShell has no layers', () => {
      const layered: Row = { ...row({ typescript: reviewOnly }), layer: 'gaming' };
      expect(problems(table(layered), [], NO_CONFIGS, resolvers)).toEqual([]);
    });

    it('asks the resolver whether a PSScriptAnalyzer rule is on', () => {
      const onlyInvoke = { powershell: { isOn: (_t: unknown, rule: string) => rule === 'AvoidUsingInvokeExpression', strict: [] } };
      expect(problems(table(row({ powershell: pssa('AvoidUsingInvokeExpression') })), [], NO_CONFIGS, onlyInvoke)).toEqual([]);
      expect(problems(table(row({ powershell: pssa('AvoidUsingWriteHost') })), [], NO_CONFIGS, onlyInvoke)).toEqual([
        "X-1: psscriptanalyzer AvoidUsingWriteHost isn't on in powershell baseline",
      ]);
    });

    it('refuses a PSScriptAnalyzer rule under another stack', () => {
      expect(problems(table(row({ go: pssa('AvoidUsingInvokeExpression') })), [], NO_CONFIGS, resolvers)).toEqual([
        "X-1: psscriptanalyzer isn't a go tool",
      ]);
    });

    it('renders a PowerShell line after Go', () => {
      const lines = render(table(row({ go: reviewOnly, powershell: pssa('AvoidUsingInvokeExpression') }))).split('\n');
      const stacks = lines.filter((line) => line.startsWith('| X-1 ')).map((line) => line.split(' | ')[4]);
      expect(stacks).toEqual(['Go', 'PowerShell']);
    });
  });

  it('lets any stack name a lower rung', () => {
    const tested: LanguageVerdict = { ...reviewOnly, enforcedBy: [{ rung: 'review' }] };
    expect(problems(table(row({ python: tested })), [], NO_CONFIGS, {})).toEqual([]);
  });

  it('still checks TypeScript lint rules against the exports', () => {
    const lint = (rule: string): LanguageVerdict => ({
      ...reviewOnly,
      enforcedBy: [{ lint: rule, in: 'default' }],
    });
    expect(problems(table(row({ typescript: lint('eqeqeq') })), [], NO_CONFIGS, {})).toEqual([]);
    expect(problems(table(row({ typescript: lint('no-eval') })), [], NO_CONFIGS, {})).toEqual([
      "X-1: no-eval isn't on in the default export",
    ]);
  });
});

describe('render', () => {
  it('writes one line per stack, TypeScript first', () => {
    const lines = render(table(row({ postgres: squawk('ban-drop-column'), typescript: reviewOnly }))).split('\n');
    const body = lines.filter((line) => line.startsWith('| X-1 '));
    expect(body).toHaveLength(2);
    expect(body[0]).toContain('| TypeScript |');
    expect(body[1]).toContain('| Postgres |');
    expect(body[1]).toContain('squawk `ban-drop-column` (baseline)');
  });

  it('renders the security rationale and says what it means', () => {
    const secure: Row = { ...row({ python: reviewOnly }), rationale: ['runtime', 'security'] };
    const markdown = render(table(secure));
    expect(markdown.split('\n').find((line) => line.startsWith('| X-1 '))).toContain('| runtime, security |');
    expect(markdown).toContain('`security` (');
  });

  it('puts layer rows under their own heading, after the core ones', () => {
    const core = { ...row({ typescript: reviewOnly }), id: 'CORE-1' };
    const layered: Row = { ...row({ typescript: reviewOnly }), id: 'GAME-1', layer: 'gaming' };
    const lines = render(table(layered, core)).split('\n');
    const heading = lines.indexOf('## Gaming layer');
    expect(heading).toBeGreaterThan(lines.findIndex((line) => line.startsWith('| CORE-1 ')));
    expect(lines.findIndex((line) => line.startsWith('| GAME-1 '))).toBeGreaterThan(heading);
    expect(lines.slice(heading)).toContain('### [Src](https://example.com)');
  });
});
