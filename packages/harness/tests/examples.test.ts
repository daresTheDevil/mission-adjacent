import { describe, expect, it } from 'vitest';

import { citation, renderPage } from '../src/examples.js';
import type { Example, Page } from '../src/examples.js';
import type { Row, Table } from '../src/applicability.js';

function row(id: string, rule: string): Row {
  return {
    id,
    source: 'Src',
    location: 'p.1',
    summary: 'Say it.',
    rationale: ['quality'],
    go: { applies: 'yes', why: 'Yes.', enforcedBy: [{ tool: 'golangci-lint', rule, in: 'baseline' }], proxy: true },
  };
}

const table: Table = {
  sources: { Src: 'https://example.com' },
  rows: [row('P10-7', 'errcheck'), row('JSF AV 115', 'errcheck'), row('P10-4', 'funlen')],
  notFromAStandard: { 'golangci-lint/nolintlint': 'Mine. Say why.' },
};

describe('citation', () => {
  it('names every row that cites the rule', () => {
    expect(citation(table, 'golangci-lint', 'errcheck')).toBe(
      'Cited by P10-7 and JSF AV 115 in [applicability](../applicability.md).',
    );
  });

  it('gives the reason for a rule no standard backs', () => {
    expect(citation(table, 'golangci-lint', 'nolintlint')).toBe('Not from a standard. Mine. Say why.');
  });

  it('throws for a rule with neither, since check:applicability should have caught it', () => {
    expect(() => citation(table, 'golangci-lint', 'gocyclo')).toThrow(/golangci-lint\/gocyclo/);
  });
});

const errcheck: Example = {
  rule: 'errcheck',
  rigor: 'baseline',
  bad: 'package sample\n\nfunc F() { os.Remove("x") }\n',
  findings: [{ line: 3, message: 'Error return value of `os.Remove` is not checked' }],
  good: 'package sample\n\nfunc F() error { return os.Remove("x") }\n',
  why: 'Cited by P10-7.',
};

const page: Page = {
  title: 'Go examples',
  source: 'samples/go/',
  intro: 'What each check flags.',
  tool: 'golangci-lint',
  lang: 'go',
  ext: '.go',
  examples: [errcheck, { ...errcheck, rule: 'gosec-G115', rigor: 'strict', good: undefined }],
};

describe('renderPage', () => {
  const lines = renderPage(page).split('\n');

  it('links each rule from the top, by its GitHub anchor', () => {
    expect(lines).toContain('- [errcheck](#errcheck)');
    expect(lines).toContain('- [gosec-G115](#gosec-g115)');
  });

  it('shows the bad code, what the tool said and the good code, in that order', () => {
    const text = renderPage(page);
    const section = text.slice(text.indexOf('## errcheck'), text.indexOf('## gosec-G115'));
    expect(section).toContain('Baseline. Cited by P10-7.');
    expect(section.indexOf('Fails:')).toBeLessThan(section.indexOf('golangci-lint says:'));
    expect(section.indexOf('golangci-lint says:')).toBeLessThan(section.indexOf('Passes:'));
    expect(section).toContain('bad.go:3: Error return value of `os.Remove` is not checked');
  });

  it('says strict only, and skips the good block when there is no good sample', () => {
    const text = renderPage(page);
    const section = text.slice(text.indexOf('## gosec-G115'));
    expect(section).toContain('Strict only.');
    expect(section).not.toContain('Passes:');
  });

  it('refuses a bad sample that fired nothing', () => {
    const quiet = { ...page, examples: [{ ...errcheck, findings: [] }] };
    expect(() => renderPage(quiet)).toThrow(/errcheck: the bad sample fired nothing/);
  });
});
