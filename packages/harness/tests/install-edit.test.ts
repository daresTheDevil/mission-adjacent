import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const EDIT = fileURLToPath(new URL('../../../scripts/install-edit.mjs', import.meta.url));

/** Runs the editor on a file with `before` in it and returns what it left there. */
function edit(command: string, name: string, before: string | undefined, pairs: string[]): string {
  const file = join(mkdtempSync(join(tmpdir(), 'install-edit-')), name);
  if (before !== undefined) {
    writeFileSync(file, before);
  }
  const run = spawnSync(process.execPath, [EDIT, command, file, ...pairs], { encoding: 'utf8' });
  if (run.status !== 0) {
    throw new Error(run.stderr);
  }
  return readFileSync(file, 'utf8');
}

describe('dev-dependencies', () => {
  const pairs = ['b=file:b.tgz', 'squawk-cli=2.70.0'];

  it('adds a devDependencies block when there is none', () => {
    const after = edit('dev-dependencies', 'package.json', '{\n  "name": "x"\n}\n', pairs);
    expect(JSON.parse(after)).toEqual({ name: 'x', devDependencies: { b: 'file:b.tgz', 'squawk-cli': '2.70.0' } });
    expect(after.endsWith('}\n')).toBe(true);
  });

  it('keeps a sorted block sorted and replaces what is already there', () => {
    const before = JSON.stringify({ devDependencies: { a: '1', b: 'old', z: '1' } }, null, 2);
    const after = JSON.parse(edit('dev-dependencies', 'package.json', before, pairs)) as {
      devDependencies: Record<string, string>;
    };
    expect(Object.entries(after.devDependencies)).toEqual([
      ['a', '1'],
      ['b', 'file:b.tgz'],
      ['squawk-cli', '2.70.0'],
      ['z', '1'],
    ]);
  });

  it('keeps the file indentation', () => {
    const before = JSON.stringify({ name: 'x' }, null, 4);
    expect(edit('dev-dependencies', 'package.json', before, pairs)).toContain('\n    "name": "x"');
  });

  it('writes the same thing twice', () => {
    const once = edit('dev-dependencies', 'package.json', '{"name":"x"}', pairs);
    expect(edit('dev-dependencies', 'package.json', once, pairs)).toBe(once);
  });
});

describe('overrides', () => {
  const pairs = ['@typescript-eslint/parser=8.60.1', 'eslint-plugin-mission-adjacent=file:vendor/p.tgz'];
  const ours = ["  '@typescript-eslint/parser': '8.60.1'", "  'eslint-plugin-mission-adjacent': 'file:vendor/p.tgz'"];

  it('creates the file when there is none', () => {
    expect(edit('overrides', 'pnpm-workspace.yaml', undefined, pairs)).toBe(['overrides:', ...ours, ''].join('\n'));
  });

  it('appends a block to a file without one', () => {
    const after = edit('overrides', 'pnpm-workspace.yaml', "packages:\n  - 'apps/*'\n", pairs);
    expect(after).toBe(["packages:", "  - 'apps/*'", '', 'overrides:', ...ours, ''].join('\n'));
  });

  it('merges into an existing block and leaves the rest alone', () => {
    const before = ['overrides:', '    left-pad: 1.3.0', "    '@typescript-eslint/parser': 8.0.0", '', 'catalog:', '  a: 1', ''];
    const after = edit('overrides', 'pnpm-workspace.yaml', before.join('\n'), pairs);
    expect(after).toBe(
      [
        'overrides:',
        '    left-pad: 1.3.0',
        "    '@typescript-eslint/parser': '8.60.1'",
        "    'eslint-plugin-mission-adjacent': 'file:vendor/p.tgz'",
        '',
        'catalog:',
        '  a: 1',
        '',
      ].join('\n'),
    );
  });

  it('writes the same thing twice', () => {
    const once = edit('overrides', 'pnpm-workspace.yaml', 'overrides:\n  left-pad: 1.3.0\n', pairs);
    expect(edit('overrides', 'pnpm-workspace.yaml', once, pairs)).toBe(once);
  });

  it('refuses an inline overrides mapping', () => {
    expect(() => edit('overrides', 'pnpm-workspace.yaml', 'overrides: {}\n', pairs)).toThrow(/one key per line/);
  });
});

describe('package-overrides', () => {
  const pairs = ['b=file:b.tgz', 'typescript-eslint=8.60.1'];

  it('merges into pnpm.overrides and leaves the rest of the pnpm field alone', () => {
    const before = { name: 'x', pnpm: { overrides: { h3: '^1.15.11', b: '1.0.0' }, onlyBuiltDependencies: ['sharp'] } };
    const after = JSON.parse(edit('package-overrides', 'package.json', JSON.stringify(before), pairs)) as {
      pnpm: { overrides: Record<string, string>; onlyBuiltDependencies: string[] };
    };
    expect(after.pnpm.overrides).toEqual({ h3: '^1.15.11', b: 'file:b.tgz', 'typescript-eslint': '8.60.1' });
    expect(after.pnpm.onlyBuiltDependencies).toEqual(['sharp']);
  });

  it('writes the same thing twice', () => {
    const once = edit('package-overrides', 'package.json', '{"name":"x","pnpm":{"overrides":{}}}', pairs);
    expect(edit('package-overrides', 'package.json', once, pairs)).toBe(once);
  });
});
