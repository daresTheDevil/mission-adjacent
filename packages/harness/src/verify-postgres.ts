/**
 * verify-postgres
 *
 * Runs squawk on each sample in `samples/postgres/<rule>/{bad,good}.sql`, once
 * with the baseline config and once with strict. A bad sample has to fire its
 * folder's rule under strict, and under baseline exactly when the rule isn't
 * one strict adds. A good sample has to leave strict silent. Exits 1 if any
 * sample doesn't, so a squawk bump that changes a rule turns CI red.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { readSamples } from './samples.js';
import type { Sample } from './samples.js';

const root = (path: string): string => fileURLToPath(new URL(`../../../${path}`, import.meta.url));

const SAMPLES_DIR = root('samples/postgres');
const BASELINE = root('configs/postgres/baseline.squawk.toml');
const STRICT = root('configs/postgres/strict.squawk.toml');

// The newest major squawk knows. prefer-repack only fires from 19, since
// REPACK doesn't exist before it.
const PG_VERSION = '19';

/** The opt-in rules strict turns on. Parsed by hand, so a reshaped file fails here. */
export function strictOnlyRules(toml: string): Set<string> {
  const match = /^included_rules\s*=\s*\[([^\]]*)\]/m.exec(toml);
  if (match === null) {
    throw new Error(`${STRICT}: no included_rules line`);
  }
  return new Set([...match[1]!.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]!));
}

/** The rule names squawk reports for one file under one config. */
function fired(config: string, file: string): Set<string> {
  const run = spawnSync(
    'squawk',
    ['--reporter', 'json', `--pg-version=${PG_VERSION}`, '--config', config, file],
    { encoding: 'utf8' },
  );
  if (run.error !== undefined) {
    throw run.error;
  }
  // squawk exits 1 when it finds something, so only the output says if it worked.
  let parsed: unknown;
  try {
    parsed = JSON.parse(run.stdout);
  } catch {
    throw new Error(`squawk gave no JSON for ${file}: ${run.stderr}`);
  }
  if (!Array.isArray(parsed)) {
    throw new Error(`squawk gave something other than a list for ${file}`);
  }
  return new Set(parsed.map((violation: unknown) => ruleName(violation, file)));
}

function ruleName(violation: unknown, file: string): string {
  if (typeof violation !== 'object' || violation === null || !('rule_name' in violation)) {
    throw new Error(`squawk gave a violation with no rule_name for ${file}`);
  }
  const name = violation.rule_name;
  if (typeof name !== 'string') {
    throw new Error(`squawk gave a non-string rule_name for ${file}`);
  }
  return name;
}

interface Checked {
  readonly sample: Sample;
  readonly baseline: Set<string>;
  readonly strict: Set<string>;
  readonly pass: boolean;
}

function check(sample: Sample, strictOnly: Set<string>): Checked {
  const file = `${SAMPLES_DIR}/${sample.path}`;
  const baseline = fired(BASELINE, file);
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
