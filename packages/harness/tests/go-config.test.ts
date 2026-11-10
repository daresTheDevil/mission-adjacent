import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { gosecRules, govetExtras, requiredFolders, reviveRules } from '../src/go-config.js';
import { hits, targetOf } from '../src/golangci.js';

const strict = readFileSync(new URL('../../../configs/go/strict.golangci.yml', import.meta.url), 'utf8');
const baseline = readFileSync(new URL('../../../configs/go/baseline.golangci.yml', import.meta.url), 'utf8');

describe('the shipped configs', () => {
  it('list the gosec rules, with G103 only in strict', () => {
    expect(gosecRules(baseline)).toEqual(['G109', 'G115', 'G602']);
    expect(gosecRules(strict)).toEqual(['G109', 'G115', 'G602', 'G103']);
  });

  it('list the revive rules', () => {
    expect(reviveRules(strict)).toEqual(['argument-limit', 'unconditional-recursion', 'modifies-parameter']);
  });

  it('add shadow to govet only in strict', () => {
    expect(govetExtras(baseline)).toEqual([]);
    expect(govetExtras(strict)).toEqual(['shadow']);
  });
});

describe('requiredFolders', () => {
  const yaml = [
    'linters:',
    '  settings:',
    '    gosec:',
    '      includes:',
    '        # a comment',
    '        - G115',
    '    govet:',
    '      enable:',
    '        - shadow',
    '    revive:',
    '      rules:',
    '        - name: argument-limit',
    '          arguments: [7]',
    '',
  ].join('\n');

  it('splits gosec and revive by rule and gives govet one more per analyzer', () => {
    expect(requiredFolders(['errcheck', 'gosec', 'govet', 'revive'], yaml)).toEqual([
      'errcheck',
      'gosec-G115',
      'govet',
      'govet-shadow',
      'revive-argument-limit',
    ]);
  });

  it('refuses gosec with no includes, which would run every rule', () => {
    expect(() => requiredFolders(['gosec'], 'linters:\n  enable:\n    - gosec\n')).toThrow(/gosec includes: none found/);
  });

  it('refuses an include that is not a gosec rule ID', () => {
    const odd = '    gosec:\n      includes:\n        - all\n';
    expect(() => gosecRules(odd)).toThrow(/unexpected entry 'all'/);
  });
});

describe('a sample folder', () => {
  it('names a linter, or a linter and its rule', () => {
    expect(targetOf('errcheck')).toEqual({ linter: 'errcheck', rule: undefined });
    expect(targetOf('revive-argument-limit')).toEqual({ linter: 'revive', rule: 'argument-limit' });
  });

  it('matches a rule by the prefix golangci-lint puts on the text', () => {
    const target = targetOf('gosec-G115');
    expect(hits(target, { linter: 'gosec', text: 'G115: integer overflow conversion int64 -> int32' })).toBe(true);
    expect(hits(target, { linter: 'gosec', text: 'G109: Potential Integer overflow' })).toBe(false);
    expect(hits(target, { linter: 'govet', text: 'G115: not gosec' })).toBe(false);
  });
});
