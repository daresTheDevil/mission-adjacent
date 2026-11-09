/**
 * verify-postgres
 *
 * Runs squawk on each sample in `samples/postgres/<rule>/{bad,good}.sql`, once
 * with the baseline config and once with strict. A bad sample has to fire its
 * folder's rule under strict, and under baseline exactly when the rule isn't
 * one strict adds. A good sample has to leave strict silent. Exits 1 if any
 * sample doesn't, so a squawk bump that changes a rule turns CI red.
 */
import { readFileSync } from 'node:fs';

import { readSamples } from './samples.js';
import type { Sample } from './samples.js';
import { SAMPLES_DIR, configFor, fired } from './squawk.js';

const STRICT = configFor('strict');

/** The opt-in rules strict turns on. Parsed by hand, so a reshaped file fails here. */
export function strictOnlyRules(toml: string): Set<string> {
  const match = /^included_rules\s*=\s*\[([^\]]*)\]/m.exec(toml);
  if (match === null) {
    throw new Error(`${STRICT}: no included_rules line`);
  }
  return new Set([...match[1]!.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]!));
}

interface Checked {
  readonly sample: Sample;
  readonly baseline: Set<string>;
  readonly strict: Set<string>;
  readonly pass: boolean;
}

function check(sample: Sample, strictOnly: Set<string>): Checked {
  const file = `${SAMPLES_DIR}/${sample.path}`;
  const baseline = fired(configFor('baseline'), file);
  const strict = fired(STRICT, file);
  if (sample.kind === 'good') {
    return { sample, baseline, strict, pass: strict.size === 0 };
  }
  const inBaseline = baseline.has(sample.rule) !== strictOnly.has(sample.rule);
  return { sample, baseline, strict, pass: strict.has(sample.rule) && inBaseline };
}

function renderTable(rows: Checked[]): string[] {
  const header = ['sample', 'baseline', 'strict', 'result'];
  const list = (rules: Set<string>): string => [...rules].sort().join(', ') || '-';
  const body = rows.map((row) => [
    row.sample.path,
    list(row.baseline),
    list(row.strict),
    row.pass ? 'PASS' : 'FAIL',
  ]);
  const widths = header.map((head, col) =>
    Math.max(head.length, ...body.map((cells) => cells[col]!.length)),
  );
  const fmt = (cells: string[]): string =>
    cells.map((cell, col) => cell.padEnd(widths[col]!)).join('  ');
  return [fmt(header), fmt(header.map((_, col) => '-'.repeat(widths[col]!))), ...body.map(fmt)];
}

function main(): void {
  const strictOnly = strictOnlyRules(readFileSync(STRICT, 'utf8'));
  const rows = readSamples(SAMPLES_DIR, '.sql').map((sample) => check(sample, strictOnly));
  for (const line of renderTable(rows)) {
    console.log(line);
  }
  const failures = rows.filter((row) => !row.pass);
  if (failures.length > 0) {
    console.error(`\n${failures.length} sample(s) failed.`);
    process.exit(1);
  }
  console.log(`\nAll ${rows.length} samples passed.`);
}

main();
