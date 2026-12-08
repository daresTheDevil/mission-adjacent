/**
 * verify-go
 *
 * Runs the pinned golangci-lint on each sample in
 * `samples/go/<linter>[-<rule>]/{bad,good}.go`, once with the baseline config
 * and once with strict. A bad sample has to fire its folder's linter or rule
 * under strict, and under baseline exactly when it isn't one strict adds.
 *
 * `samples/go-gaming/` is the gaming layer. Its bad samples have to fire under
 * both rigors with the layer and stay quiet without it. Every good sample, core
 * or gaming, has to leave all four configs silent.
 *
 * Every linter and sub-rule a config turns on needs a folder, and every folder
 * needs something turned on. Exits 1 if any of that fails, so a golangci-lint
 * bump that changes a linter turns CI red.
 */
import type { Layer, Rigor } from './applicability.js';
import { GAMING_SAMPLES_DIR, allSamples, configText, foldersFor, hits, lintSamples, targetOf } from './golangci.js';
import type { Issue } from './golangci.js';
import { readSamples } from './samples.js';
import type { Sample } from './samples.js';

// What strict adds over baseline. A sample listed here that fires at baseline,
// or one missing that doesn't, fails, so this can't drift from the configs.
const STRICT_ONLY = new Set(['errorlint', 'forcetypeassert', 'gosec-G101', 'gosec-G103', 'govet-shadow', 'mnd', 'norecursion']);

interface Run {
  readonly name: string;
  readonly rigor: Rigor;
  readonly layers: readonly Layer[];
}

const RUNS: readonly Run[] = [
  { name: 'baseline', rigor: 'baseline', layers: [] },
  { name: 'strict', rigor: 'strict', layers: [] },
  { name: 'baseline+gaming', rigor: 'baseline', layers: ['gaming'] },
  { name: 'strict+gaming', rigor: 'strict', layers: ['gaming'] },
];

/** Issues on one sample, per run, in RUNS order. */
type Results = readonly (readonly Issue[])[];

interface Checked {
  readonly sample: Sample;
  readonly results: Results;
  readonly pass: boolean;
}

function check(sample: Sample, gaming: boolean, results: Results): Checked {
  const [baseline = [], strict = [], baselineGaming = [], strictGaming = []] = results;
  if (sample.kind === 'good') {
    return { sample, results, pass: results.every((issues) => issues.length === 0) };
  }
  const target = targetOf(sample.rule);
  const fires = (issues: readonly Issue[]): boolean => issues.some((issue) => hits(target, issue));
  if (gaming) {
    const pass = fires(baselineGaming) && fires(strictGaming) && !fires(baseline) && !fires(strict);
    return { sample, results, pass };
  }
  return { sample, results, pass: fires(strict) && fires(baseline) !== STRICT_ONLY.has(sample.rule) };
}

function coverageErrors(core: ReadonlySet<string>, gaming: ReadonlySet<string>): string[] {
  const strict = new Set(foldersFor(configText('strict')));
  const withGaming = new Set(foldersFor(configText('strict', ['gaming'])));
  const layerOnly = new Set([...withGaming].filter((folder) => !strict.has(folder)));
  const mismatch = (dir: string, label: string, required: ReadonlySet<string>, folders: ReadonlySet<string>) => [
    ...[...required]
      .filter((folder) => !folders.has(folder))
      .map((folder) => `${label} turns on ${folder} and ${dir}/${folder}/ doesn't exist.`),
    ...[...folders]
      .filter((folder) => !required.has(folder))
      .map((folder) => `${dir}/${folder}/ is for something ${label} doesn't turn on.`),
  ];
  return [
    ...mismatch('samples/go', 'strict', strict, core),
    ...mismatch('samples/go-gaming', 'the gaming layer', layerOnly, gaming),
  ];
}

function renderTable(rows: readonly Checked[]): string[] {
  const header = ['sample', ...RUNS.map((run) => run.name), 'result'];
  const list = (issues: readonly Issue[]): string =>
    [...new Set(issues.map((issue) => issue.linter))].sort().join(', ') || '-';
  const body = rows.map((row) => [row.sample.path, ...row.results.map(list), row.pass ? 'PASS' : 'FAIL']);
  const widths = header.map((head, col) => Math.max(head.length, ...body.map((cells) => (cells[col] ?? '').length)));
  const fmt = (cells: string[]): string => cells.map((cell, col) => cell.padEnd(widths[col] ?? 0)).join('  ');
  return [fmt(header), fmt(widths.map((width) => '-'.repeat(width))), ...body.map(fmt)];
}

function main(): void {
  const samples = allSamples();
  const gaming = new Set(readSamples(GAMING_SAMPLES_DIR, '.go').map((sample) => sample.rule));
  const issues = RUNS.map((run) => lintSamples(samples, configText(run.rigor, run.layers)));
  const rows = samples.map((sample) =>
    check(
      sample,
      gaming.has(sample.rule),
      issues.map((byPath) => byPath.get(sample.path) ?? []),
    ),
  );
  for (const line of renderTable(rows)) {
    console.log(line);
  }
  const failures = rows.filter((row) => !row.pass);
  const core = new Set(samples.map((sample) => sample.rule).filter((rule) => !gaming.has(rule)));
  const coverage = coverageErrors(core, gaming);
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
