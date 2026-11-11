import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const script = fileURLToPath(new URL('../../../scripts/compose-golangci.sh', import.meta.url));
const baseline = fileURLToPath(new URL('../../../configs/go/baseline.golangci.yml', import.meta.url));

function compose(config: string, ...layers: string[]): { status: number; out: string; err: string } {
  const run = spawnSync('bash', [script, config, ...layers], { encoding: 'utf8' });
  return { status: run.status ?? -1, out: run.stdout, err: run.stderr };
}

function configWith(text: string): string {
  const path = join(mkdtempSync(join(tmpdir(), 'ma-compose-')), 'config.yml');
  writeFileSync(path, text);
  return path;
}

describe('compose-golangci.sh', () => {
  it('prints a config unchanged with no layers', () => {
    const run = compose(baseline);
    expect(run.status, run.err).toBe(0);
    expect(run.out).toBe(readFileSync(baseline, 'utf8'));
  });

  it('adds G404 and the gaming rules for gaming', () => {
    const run = compose(baseline, 'gaming');
    expect(run.status, run.err).toBe(0);
    expect(run.out).toMatch(/^ {6}includes:\n(?: {8}#.*\n)* {8}- G404\n/m);
    expect(run.out).toContain(
      '          rules: ${config-path}/mission-adjacent/rules.go,${config-path}/mission-adjacent/rules-gaming.go\n',
    );
    const added = run.out.split('\n').length - readFileSync(baseline, 'utf8').split('\n').length;
    expect(added).toBe(2);
  });

  it('refuses a layer it does not know', () => {
    const run = compose(baseline, 'poker');
    expect(run.status).toBe(1);
    expect(run.err).toContain('no Go layer named poker');
  });

  it('refuses a config without the lines a layer edits', () => {
    const noGosec = configWith('version: "2"\nlinters:\n  settings:\n    gocritic:\n      settings:\n        ruleguard:\n          rules: x.go\n');
    const run = compose(noGosec, 'gaming');
    expect(run.status).toBe(1);
    expect(run.err).toContain("doesn't have gosec includes and one ruleguard rules line");
  });
});
