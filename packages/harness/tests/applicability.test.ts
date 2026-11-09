import { describe, expect, it } from 'vitest';

import { problems, render } from '../src/applicability.js';
import type { Configs, LanguageVerdict, Row, Table, ToolResolver } from '../src/applicability.js';

const NO_CONFIGS: Configs = { spine: {}, default: { eqeqeq: 'error' }, loud: {} };

const reviewOnly: LanguageVerdict = { applies: 'yes', why: 'Read it.', enforcedBy: [], proxy: false };

function row(stacks: Partial<Pick<Row, 'typescript' | 'postgres' | 'go' | 'python'>>): Row {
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
});
