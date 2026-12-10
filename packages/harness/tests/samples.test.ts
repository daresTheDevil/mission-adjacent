import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readSamples } from '../src/samples.js';

let stackDir: string;

beforeEach(() => {
  stackDir = mkdtempSync(join(tmpdir(), 'samples-'));
});

afterEach(() => {
  rmSync(stackDir, { recursive: true, force: true });
});

function put(path: string, code = 'export {};\n'): void {
  const full = join(stackDir, path);
  mkdirSync(join(full, '..'), { recursive: true });
  writeFileSync(full, code);
}

describe('readSamples', () => {
  it('reads every rule folder, bad before good', () => {
    put('b-rule/bad.ts', 'b bad');
    put('a-rule/good.ts', 'a good');
    put('a-rule/bad.ts', 'a bad');
    expect(readSamples(stackDir, '.ts')).toEqual([
      { rule: 'a-rule', kind: 'bad', path: 'a-rule/bad.ts', code: 'a bad' },
      { rule: 'a-rule', kind: 'good', path: 'a-rule/good.ts', code: 'a good' },
      { rule: 'b-rule', kind: 'bad', path: 'b-rule/bad.ts', code: 'b bad' },
    ]);
  });

  it('picks up a new rule folder with no code change', () => {
    put('a-rule/bad.ts');
    expect(readSamples(stackDir, '.ts')).toHaveLength(1);
    put('new-rule/bad.ts');
    put('new-rule/good.ts');
    expect(readSamples(stackDir, '.ts').map((s) => s.path)).toContain('new-rule/good.ts');
  });

  it('throws on a rule folder with no bad sample', () => {
    put('a-rule/good.ts');
    expect(() => readSamples(stackDir, '.ts')).toThrow(/no bad\.ts/);
  });

  it('throws on a file that is neither bad nor good', () => {
    put('a-rule/bad.ts');
    put('a-rule/bad.js');
    expect(() => readSamples(stackDir, '.ts')).toThrow(/found bad\.js/);
  });

  it('throws on a loose file next to the rule folders', () => {
    put('a-rule/bad.ts');
    put('stray.ts');
    expect(() => readSamples(stackDir, '.ts')).toThrow(/expected a rule folder/);
  });

  it('throws on an empty stack folder', () => {
    expect(() => readSamples(stackDir, '.ts')).toThrow(/no rule folders/);
  });

  it('takes any of several extensions, one file per kind', () => {
    put('module-rule/bad.psm1', 'module bad');
    put('module-rule/good.psm1', 'module good');
    put('script-rule/bad.ps1', 'script bad');
    expect(readSamples(stackDir, '.ps1', '.psm1').map((s) => s.path)).toEqual([
      'module-rule/bad.psm1',
      'module-rule/good.psm1',
      'script-rule/bad.ps1',
    ]);
  });

  it('throws on two files of one kind', () => {
    put('a-rule/bad.ps1');
    put('a-rule/bad.psm1');
    expect(() => readSamples(stackDir, '.ps1', '.psm1')).toThrow(/bad\.ps1 and bad\.psm1/);
  });

  it('ignores dotfiles', () => {
    put('.DS_Store');
    put('a-rule/.DS_Store');
    put('a-rule/bad.ts');
    expect(readSamples(stackDir, '.ts')).toHaveLength(1);
  });
});
