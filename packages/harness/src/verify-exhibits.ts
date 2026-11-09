/**
 * verify-exhibits
 *
 * Lints each sample in `samples/typescript/<rule>/{bad,good}.ts` twice: once
 * with `js.configs.recommended`, the baseline everyone already runs, and once
 * with `spine`. Every sample has to pass the baseline clean. A bad sample has to
 * fire its folder's rule, a good one has to leave the spine silent. Exits 1 if
 * any sample doesn't, so the day a rule stops firing, CI goes red.
 */
import { fileURLToPath } from 'node:url';
import { Linter } from 'eslint';
import js from '@eslint/js';
// The config package ships no .d.ts. eslint-config-mission-adjacent.d.ts
// declares it here.
import { spine } from 'eslint-config-mission-adjacent';
import { readSamples } from './samples.js';
import type { Sample } from './samples.js';

// Same depth from src/ and dist/, so this works built or under tsx.
const SAMPLES_DIR = fileURLToPath(new URL('../../../samples/typescript', import.meta.url));
const RULE_PREFIX = 'mission-adjacent/';

// ESLint skips a .ts file no block names. The baseline keeps its default
// parser, so a sample with TypeScript-only syntax fails it with a parse error.
const BASELINE: Linter.Config[] = [{ files: ['**/*.ts'] }, js.configs.recommended as Linter.Config];

/** What each config reported for one snippet. */
interface VerifyResult {
  /** How many messages `js.configs.recommended` emitted. The baseline. */
  recommendedCount: number;
  /** How many messages the mission-adjacent spine emitted. */
  oursCount: number;
  /** The rule IDs the spine fired (deduped, in first-seen order). */
  oursRules: string[];
}

/**
 * Lint `code` with the baseline and with the spine. No I/O, no exit.
 *
 * @param code the source snippet to lint
 * @param filename relative, since ESLint ignores files outside its cwd
 * @returns the message counts from each config and the rule IDs the spine fired
 */
export function verifyExhibit(code: string, filename: string): VerifyResult {
  const linter = new Linter();
  const options = { filename };
  const recommended = linter.verify(code, BASELINE, options);
  const ours = linter.verify(code, spine, options);

  const oursRules: string[] = [];
  for (const message of ours) {
    if (message.ruleId !== null && !oursRules.includes(message.ruleId)) {
      oursRules.push(message.ruleId);
    }
  }

  return {
    recommendedCount: recommended.length,
    oursCount: ours.length,
    oursRules,
  };
}

/** A sample with its result. */
interface CheckedSample extends Sample {
  result: VerifyResult;
  pass: boolean;
}

function evaluate(sample: Sample): CheckedSample {
  const result = verifyExhibit(sample.code, sample.path);
  const recommendedSilent = result.recommendedCount === 0;
  const oursMatches =
    sample.kind === 'good'
      ? result.oursCount === 0
      : result.oursRules.includes(`${RULE_PREFIX}${sample.rule}`);
  return { ...sample, result, pass: recommendedSilent && oursMatches };
}

/** The results as an aligned table, one string per line. */
function renderTable(rows: CheckedSample[]): string[] {
  const header = ['sample', 'recommended', 'ours', 'fired', 'result'];
  const body = rows.map((row) => [
    row.path,
    String(row.result.recommendedCount),
    String(row.result.oursCount),
    row.result.oursRules.join(', ') || '-',
    row.pass ? 'PASS' : 'FAIL',
  ]);

  const widths = header.map((head, col) =>
    Math.max(head.length, ...body.map((cells) => cells[col]!.length)),
  );
  const fmt = (cells: string[]): string =>
    cells.map((cell, col) => cell.padEnd(widths[col]!)).join('  ');

  return [fmt(header), fmt(header.map((_, col) => '-'.repeat(widths[col]!))), ...body.map(fmt)];
}

/** Print the table. Exit 1 if any sample failed. */
function main(): void {
  const rows = readSamples(SAMPLES_DIR, '.ts').map(evaluate);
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
