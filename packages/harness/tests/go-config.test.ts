import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { gosecRules, govetExtras, requiredFolders, reviveRules, ruleguardRules } from '../src/go-config.js';
import { hits, targetOf } from '../src/golangci.js';

const strict = readFileSync(new URL('../../../configs/go/strict.golangci.yml', import.meta.url), 'utf8');
const baseline = readFileSync(new URL('../../../configs/go/baseline.golangci.yml', import.meta.url), 'utf8');
const rules = readFileSync(new URL('../../../configs/go/rules.go', import.meta.url), 'utf8');

describe('the shipped configs', () => {
  it('list the gosec rules, with G101 and G103 only in strict', () => {
    const security = ['G201', 'G202', 'G701', 'G702', 'G703', 'G704', 'G705', 'G706', 'G707', 'G708', 'G709', 'G710'];
    expect(gosecRules(baseline)).toEqual(['G109', 'G115', 'G602', ...security]);
    expect(gosecRules(strict)).toEqual(['G109', 'G115', 'G602', ...security, 'G101', 'G103']);
  });

  it('skip G101 in test files, and only G101', () => {
    expect(strict).toContain('      - path: _test\\.go$\n        linters: [gosec]\n        text: "^G101:"\n');
    expect(baseline).not.toContain('G101');
  });

  it('list the revive rules', () => {
    expect(reviveRules(strict)).toEqual(['argument-limit', 'unconditional-recursion', 'modifies-parameter']);
  });

  it('limit gocritic to ruleguard in both', () => {
    expect(requiredFolders(['gocritic'], baseline, rules)).toEqual(['ruleguard-noGoto']);
    expect(requiredFolders(['gocritic'], strict, rules)).toEqual(['ruleguard-noGoto']);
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
    expect(requiredFolders(['errcheck', 'gosec', 'govet', 'revive'], yaml, '')).toEqual([
      'errcheck',
      'gosec-G115',
      'govet',
      'govet-shadow',
      'revive-argument-limit',
    ]);
  });

  it('refuses gosec with no includes, which would run every rule', () => {
    expect(() => requiredFolders(['gosec'], 'linters:\n  enable:\n    - gosec\n', '')).toThrow(
      /gosec includes: none found/,
    );
  });

  const gocritic = (checks: string): string =>
    `    gocritic:\n      enabled-checks:\n${checks}      disable-all: true\n`;
  const rulesFile = [
    '//go:build ruleguard',
    '',
    'package gorules',
    '',
    'func noGoto(m dsl.Matcher) {',
    '}',
    '',
    'func noPanic(m dsl.Matcher) {',
    '}',
    '',
  ].join('\n');

  it('gives gocritic one folder per ruleguard rule', () => {
    expect(requiredFolders(['gocritic'], gocritic('        - ruleguard\n'), rulesFile)).toEqual([
      'ruleguard-noGoto',
      'ruleguard-noPanic',
    ]);
  });

  it('refuses gocritic checks other than ruleguard, which have no samples', () => {
    expect(() =>
      requiredFolders(['gocritic'], gocritic('        - ruleguard\n        - appendAssign\n'), rulesFile),
    ).toThrow(/gocritic enabled-checks: only ruleguard/);
    expect(() => requiredFolders(['gocritic'], 'linters:\n  enable:\n    - gocritic\n', rulesFile)).toThrow(
      /gocritic enabled-checks: only ruleguard/,
    );
  });

  it('refuses a rules file with no rules', () => {
    expect(() => ruleguardRules('package gorules\n')).toThrow(/ruleguard rules: none found/);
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

  it('maps a ruleguard rule to gocritic, which reports it as ruleguard', () => {
    const target = targetOf('ruleguard-noGoto');
    expect(target).toEqual({ linter: 'gocritic', rule: 'ruleguard: noGoto' });
    expect(hits(target, { linter: 'gocritic', text: 'ruleguard: noGoto: use a loop (JSF AV 189)' })).toBe(true);
    expect(hits(target, { linter: 'gocritic', text: 'ruleguard: noPanic: no' })).toBe(false);
  });

  it('matches a rule by the prefix golangci-lint puts on the text', () => {
    const target = targetOf('gosec-G115');
    expect(hits(target, { linter: 'gosec', text: 'G115: integer overflow conversion int64 -> int32' })).toBe(true);
    expect(hits(target, { linter: 'gosec', text: 'G109: Potential Integer overflow' })).toBe(false);
    expect(hits(target, { linter: 'govet', text: 'G115: not gosec' })).toBe(false);
  });
});
