/**
 * verify-powershell
 *
 * Runs the pinned PSScriptAnalyzer on each sample in
 * `samples/powershell/<rule>/{bad,good}.ps1` (or `.psm1`), once with the baseline settings
 * and once with strict. A bad sample has to fire its rule under strict, and
 * under baseline exactly when it isn't one strict adds. A good sample has to
 * leave both silent.
 *
 * Every rule strict runs needs a folder, and every folder needs a rule strict
 * runs. The wrapper has to pass strict too, since every repo it's installed in
 * lints it. Exits 1 if any of that fails, so a PSScriptAnalyzer bump that
 * changes a rule turns CI red.
 */
import type { Rigor } from './applicability.js';
import { WRAPPER_PATH, folderOf, includedRules, lint, lintSamples, readPowerShellSamples, ruleOf } from './psscriptanalyzer.js';
import type { Finding } from './psscriptanalyzer.js';
import type { Sample } from './samples.js';

// What strict adds over baseline. A sample listed here that fires at baseline,
// or one missing that doesn't, fails, so this can't drift from the settings.
const STRICT_ONLY = new Set([
  'AvoidUsingCmdletAliases',
  'AvoidUsingPositionalParameters',
  'AvoidUsingWMICmdlet',
  'AvoidUsingWriteHost',
  'UseApprovedVerbs',
  'UseConsistentParametersKind',
  'UseShouldProcessForStateChangingFunctions',
  'UseSupportsShouldProcess',
  'UseDeclaredVarsMoreThanAssignments',
  'ReviewUnusedParameter',
]);

const RIGORS: readonly Rigor[] = ['baseline', 'strict'];

/** Findings on one sample, per rigor, in RIGORS order. */
type Results = readonly (readonly Finding[])[];

interface Checked {
  readonly sample: Sample;
  readonly results: Results;
  readonly pass: boolean;
}

function check(sample: Sample, results: Results): Checked {
  const [baseline = [], strict = []] = results;
  if (sample.kind === 'good') {
    return { sample, results, pass: results.every((findings) => findings.length === 0) };
  }
  const fires = (findings: readonly Finding[]): boolean => findings.some((finding) => finding.rule === ruleOf(sample.rule));
  return { sample, results, pass: fires(strict) && fires(baseline) !== STRICT_ONLY.has(sample.rule) };
}

function coverageErrors(samples: readonly Sample[]): string[] {
  const strict = new Set(includedRules('strict'));
  const folders = new Set(samples.map((sample) => sample.rule));
  const withGood = new Set(samples.filter((sample) => sample.kind === 'good').map((sample) => sample.rule));
  return [
    ...[...strict]
      .filter((rule) => !folders.has(folderOf(rule)))
      .map((rule) => `strict runs ${rule} and samples/powershell/${folderOf(rule)}/ doesn't exist.`),
    ...[...folders]
      .filter((folder) => !strict.has(ruleOf(folder)))
      .map((folder) => `samples/powershell/${folder}/ is for something strict doesn't run.`),
    ...[...folders]
      .filter((folder) => !withGood.has(folder))
      .map((folder) => `samples/powershell/${folder}/ has no good sample. Every rule needs code it leaves alone.`),
  ];
}

function renderTable(rows: readonly Checked[]): string[] {
  const header = ['sample', ...RIGORS, 'result'];
  const list = (findings: readonly Finding[]): string =>
    [...new Set(findings.map((finding) => finding.rule))].sort().join(', ') || '-';
  const body = rows.map((row) => [row.sample.path, ...row.results.map(list), row.pass ? 'PASS' : 'FAIL']);
  const widths = header.map((head, col) => Math.max(head.length, ...body.map((cells) => (cells[col] ?? '').length)));
  const fmt = (cells: string[]): string => cells.map((cell, col) => cell.padEnd(widths[col] ?? 0)).join('  ');
  return [fmt(header), fmt(widths.map((width) => '-'.repeat(width))), ...body.map(fmt)];
}

function main(): void {
  const samples = readPowerShellSamples();
  const findings = RIGORS.map((rigor) => lintSamples(rigor));
  const rows = samples.map((sample) =>
    check(
      sample,
      findings.map((byPath) => byPath.get(sample.path) ?? []),
    ),
  );
  for (const line of renderTable(rows)) {
    console.log(line);
  }
  const failures = rows.filter((row) => !row.pass);
  const coverage = coverageErrors(samples);
  for (const error of coverage) {
    console.error(error);
  }
  const own = lint('strict', WRAPPER_PATH);
  for (const finding of own) {
    console.error(`${finding.file}:${String(finding.line)}: ${finding.rule}: ${finding.message}`);
  }
  if (failures.length > 0 || coverage.length > 0 || own.length > 0) {
    console.error(
      `\n${failures.length} sample(s) failed, ${coverage.length} coverage problem(s), ${own.length} problem(s) in ${WRAPPER_PATH}.`,
    );
    process.exit(1);
  }
  console.log(`\nAll ${rows.length} samples passed, and ${WRAPPER_PATH} is clean under strict.`);
}

main();
