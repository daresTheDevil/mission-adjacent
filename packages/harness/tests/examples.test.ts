import { describe, expect, it } from 'vitest';

import { citation, renderPage } from '../src/examples.js';
import type { Example, Page } from '../src/examples.js';
import type { Row, Table } from '../src/applicability.js';

function psRow(id: string, rule: string): Row {
  return {
    id,
    source: 'Src',
    location: 'p.1',
    summary: 'Say it.',
    rationale: ['security'],
    powershell: { applies: 'yes', why: 'Yes.', enforcedBy: [{ tool: 'psscriptanalyzer', rule, in: 'baseline' }], proxy: true },
  };
}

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

  it('finds a PowerShell row', () => {
    const withPs: Table = { ...table, rows: [...table.rows, psRow('ASVS 1.3.2', 'AvoidUsingInvokeExpression')] };
    expect(citation(withPs, 'psscriptanalyzer', 'AvoidUsingInvokeExpression')).toBe(
      'Cited by ASVS 1.3.2 in [applicability](../applicability.md).',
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
  file: 'bad.go',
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
  examples: [errcheck, { ...errcheck, rule: 'gosec-G115', rigor: 'strict', good: undefined }],
};

describe('renderPage', () => {
  const lines = renderPage(page).split('\n');

  it('links each rule from the top, by its GitHub anchor', () => {
    expect(lines).toContain('- [errcheck](#errcheck)');
    expect(lines).toContain('- [gosec-G115](#gosec-g115)');
  });

  it('puts the bad and good code side by side, then what the tool said', () => {
    const text = renderPage(page);
    const section = text.slice(text.indexOf('## errcheck'), text.indexOf('## gosec-G115'));
    expect(section).toContain('Baseline. Cited by P10-7.');
    expect(section).toContain('<tr><th>Fails</th><th>Passes</th></tr>');
    // GitHub only renders a code block in a table cell with blank lines around it.
    expect(section).toContain('<td>\n\n```go\npackage sample');
    expect(section.indexOf('os.Remove("x") }')).toBeLessThan(section.indexOf('return os.Remove'));
    expect(section.indexOf('</table>')).toBeLessThan(section.indexOf('golangci-lint says:'));
    expect(section).toContain('bad.go:3: Error return value of `os.Remove` is not checked');
  });

  it('says strict only, and skips the good block when there is no good sample', () => {
    const text = renderPage(page);
    const section = text.slice(text.indexOf('## gosec-G115'));
    expect(section).toContain('Strict only.');
    expect(section).toContain('Fails:');
    expect(section).not.toContain('<table>');
  });

  it('wraps a long message at 80 columns, indenting what follows', () => {
    const long = { line: 2, message: `${'word '.repeat(30)}end` };
    const text = renderPage({ ...page, examples: [{ ...errcheck, findings: [long] }] });
    const said = text.slice(text.indexOf('golangci-lint says:'));
    const lines = said.split('\n').filter((line) => line.includes('word'));
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((line) => line.length <= 80)).toBe(true);
    expect(lines[0]).toMatch(/^bad\.go:2: word/);
    expect(lines[1]).toMatch(/^  word/);
  });

  it("names each finding's own sample file, for a stack with more than one extension", () => {
    const module = { ...errcheck, file: 'bad.psm1', findings: [{ line: 1, message: 'Avoid creating functions with a Global scope.' }] };
    const text = renderPage({ ...page, examples: [module] });
    expect(text).toContain('bad.psm1:1: Avoid creating functions with a Global scope.');
  });

  it('refuses a bad sample that fired nothing', () => {
    const quiet = { ...page, examples: [{ ...errcheck, findings: [] }] };
    expect(() => renderPage(quiet)).toThrow(/errcheck: the bad sample fired nothing/);
  });
});
