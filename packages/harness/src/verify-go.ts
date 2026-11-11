/**
 * verify-go
 *
 * Runs the pinned golangci-lint on each sample in
 * `samples/go/<linter>[-<rule>]/{bad,good}.go`, once with the baseline config
 * and once with strict. A bad sample has to fire its folder's linter or rule
 * under strict, and under baseline exactly when it isn't one strict adds. A good
 * sample has to leave both silent. Every linter and sub-rule strict turns on
 * needs a folder, and every folder needs something strict turns on. Exits 1 if
 * any of that fails, so a golangci-lint bump that changes a linter turns CI red.
 */
import { readFileSync } from 'node:fs';

import { requiredFolders } from './go-config.js';
import { RULES_FILE, SAMPLES_DIR, configFor, enabledLinters, hits, lintSamples, targetOf } from './golangci.js';
import type { Issue } from './golangci.js';
import { readSamples } from './samples.js';
import type { Sample } from './samples.js';

// What strict adds over baseline. A sample listed here that fires at baseline,
// or one missing that doesn't, fails, so this can't drift from the configs.
const STRICT_ONLY = new Set(['errorlint', 'forcetypeassert', 'gosec-G103', 'govet-shadow', 'mnd']);

interface Checked {
  readonly sample: Sample;
  readonly baseline: readonly Issue[];
  readonly strict: readonly Issue[];
  readonly pass: boolean;
}

function check(sample: Sample, baseline: readonly Issue[], strict: readonly Issue[]): Checked {
  if (sample.kind === 'good') {
    return { sample, baseline, strict, pass: baseline.length === 0 && strict.length === 0 };
  }
  const target = targetOf(sample.rule);
  const firesBaseline = baseline.some((issue) => hits(target, issue));
  const firesStrict = strict.some((issue) => hits(target, issue));
  return { sample, baseline, strict, pass: firesStrict && firesBaseline !== STRICT_ONLY.has(sample.rule) };
}

function coverageErrors(folders: ReadonlySet<string>): string[] {
  const strict = configFor('strict');
  const required = new Set(requiredFolders(enabledLinters(strict), readFileSync(strict, 'utf8'), readFileSync(RULES_FILE, 'utf8')));
  const missing = [...required].filter((folder) => !folders.has(folder));
  const extra = [...folders].filter((folder) => !required.has(folder));
  return [
    ...missing.map((folder) => `strict turns on ${folder} and samples/go/${folder}/ doesn't exist.`),
    ...extra.map((folder) => `samples/go/${folder}/ is for something strict doesn't turn on.`),
  ];
}

function renderTable(rows: readonly Checked[]): string[] {
  const header = ['sample', 'baseline', 'strict', 'result'];
  const list = (issues: readonly Issue[]): string =>
    [...new Set(issues.map((issue) => issue.linter))].sort().join(', ') || '-';
  const body = rows.map((row) => [row.sample.path, list(row.baseline), list(row.strict), row.pass ? 'PASS' : 'FAIL']);
  const widths = header.map((head, col) => Math.max(head.length, ...body.map((cells) => (cells[col] ?? '').length)));
  const fmt = (cells: string[]): string => cells.map((cell, col) => cell.padEnd(widths[col] ?? 0)).join('  ');
  return [fmt(header), fmt(widths.map((width) => '-'.repeat(width))), ...body.map(fmt)];
}

function main(): void {
  const samples = readSamples(SAMPLES_DIR, '.go');
  const baseline = lintSamples(samples, configFor('baseline'));
  const strict = lintSamples(samples, configFor('strict'));
  const rows = samples.map((sample) =>
    check(sample, baseline.get(sample.path) ?? [], strict.get(sample.path) ?? []),
  );
  for (const line of renderTable(rows)) {
    console.log(line);
  }
  const failures = rows.filter((row) => !row.pass);
  const coverage = coverageErrors(new Set(samples.map((sample) => sample.rule)));
  for (const error of coverage) {
    console.error(error);
  }
  if (failures.length > 0 || coverage.length > 0) {
    console.error(`\n${failures.length} sample(s) failed, ${coverage.length} coverage problem(s).`);
    process.exit(1);
  }
  console.log(`\nAll ${rows.length} samples passed.`);
}

main();
