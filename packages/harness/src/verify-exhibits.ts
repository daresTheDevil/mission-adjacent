/**
 * verify-exhibits
 *
 * Lints each sample twice: once with `js.configs.recommended`, the baseline
 * everyone already runs, and once with `spine`. A sample passes when the
 * baseline is silent and the spine fires the rule the sample names, or stays
 * silent if it names none. Exits 1 if any sample doesn't, so the day a rule
 * stops firing, CI goes red.
 *
 * The samples are inline below. Real exhibit files don't exist yet.
 */
import { Linter } from 'eslint';
import js from '@eslint/js';
// The config package ships no .d.ts. eslint-config-mission-adjacent.d.ts
// declares it here.
import { spine } from 'eslint-config-mission-adjacent';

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
 * @returns the message counts from each config and the rule IDs the spine fired
 */
export function verifyExhibit(code: string): VerifyResult {
  const linter = new Linter();
  // The spine only claims the files it names, so give the snippet a name.
  const options = { filename: 'exhibit.js' };
  const recommended = linter.verify(code, [js.configs.recommended as Linter.Config], options);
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

/** One sample and what the spine should do with it. */
interface Sample {
  /** Human label for the table. */
  name: string;
  /** The snippet to lint. Must pass `js.configs.recommended` clean (recommended:0). */
  code: string;
  /**
   * The rule the spine should fire. `null` means both configs stay silent: a
   * control that shows the spine doesn't fire on everything.
   */
  expect: string | null;
}

/**
 * Every `code` here has to lint clean under `js.configs.recommended`, no unused
 * vars and no undefined names, or the comparison means nothing.
 */
const SAMPLES: Sample[] = [
  {
    // Money math with no checks on its inputs. The baseline is fine with it.
    name: 'payout calc, no asserts',
    code: [
      'export function applyPayout(bet, multiplier) {',
      '  const gross = bet * multiplier;',
      '  const net = gross - gross * 0.05;',
      '  return Math.round(net);',
      '}',
      '',
    ].join('\n'),
    expect: 'mission-adjacent/require-assertion-density',
  },
  {
    // Control. Too small to need assertions, so both configs stay silent.
    name: 'trivial accessor (control)',
    code: ['export function identity(x) {', '  return x;', '}', ''].join('\n'),
    expect: null,
  },
  {
    // Control. A for-of over a list ends when the list does. The two asserts
    // keep assertion density quiet, so this tests the loop alone: bounded-loops
    // only flags loops that are infinite on their face.
    name: 'bounded for-of over fixed list (control)',
    code: [
      '/* global assert */',
      'export function sumSelected(row, props) {',
      '  assert(row !== null);',
      '  assert(Array.isArray(props));',
      '  let total = 0;',
      '  for (const prop of props) {',
      '    total += Number(row[prop]);',
      '  }',
      '  return total;',
      '}',
      '',
    ].join('\n'),
    expect: null,
  },
  {
    // A poll loop with no way out. The baseline's no-constant-condition lets
    // while (true) through by default. The asserts keep assertion density quiet.
    name: 'while(true) poll, no escape',
    code: [
      '/* global assert, handle */',
      'export function drain(queue) {',
      '  assert(queue !== null);',
      '  assert(typeof queue.pop === "function");',
      '  while (true) {',
      '    const job = queue.pop();',
      '    handle(job);',
      '  }',
      '}',
      '',
    ].join('\n'),
    expect: 'mission-adjacent/bounded-loops',
  },
  {
    // A tree walk with no base case. Assertion density fires here too, so the
    // check is that no-unbounded-recursion is among the rules, not the only one.
    name: 'tree walk, no base case',
    code: [
      '/* global assert */',
      'export function walk(node) {',
      '  assert(node !== null);',
      '  const left = walk(node.left);',
      '  const right = walk(node.right);',
      '  return left + right;',
      '}',
      '',
    ].join('\n'),
    expect: 'mission-adjacent/no-unbounded-recursion',
  },
];

/** A sample with its result. */
interface CheckedSample extends Sample {
  result: VerifyResult;
  pass: boolean;
}

function evaluate(sample: Sample): CheckedSample {
  const result = verifyExhibit(sample.code);
  const recommendedSilent = result.recommendedCount === 0;
  const oursMatches =
    sample.expect === null
      ? result.oursCount === 0
      : result.oursRules.includes(sample.expect);
  return { ...sample, result, pass: recommendedSilent && oursMatches };
}

/** The results as an aligned table, one string per line. */
function renderTable(rows: CheckedSample[]): string[] {
  const header = ['sample', 'recommended', 'ours', 'fired', 'result'];
  const body = rows.map((row) => [
    row.name,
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
  const rows = SAMPLES.map(evaluate);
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
