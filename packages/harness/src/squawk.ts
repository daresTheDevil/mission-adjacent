/**
 * Runs the pinned squawk on the Postgres samples. `verify:postgres` uses it to
 * prove each sample, and `check:applicability` uses it to ask whether a rule is
 * on at a rigor, so neither keeps its own list of squawk's defaults.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import type { Rigor } from './applicability.js';
import { readSamples } from './samples.js';

// Same depth from src/ and dist/, so this works built or under tsx.
const root = (path: string): string => fileURLToPath(new URL(`../../../${path}`, import.meta.url));

export const SAMPLES_DIR = root('samples/postgres');

export function configFor(rigor: Rigor): string {
  return root(`configs/postgres/${rigor}.squawk.toml`);
}

// The newest major squawk knows. prefer-repack only fires from 19, since
// REPACK doesn't exist before it.
const PG_VERSION = '19';

/** One squawk report. Line is 1-based here, squawk's own is 0-based. */
export interface Violation {
  readonly rule: string;
  readonly line: number;
  readonly message: string;
  readonly help: string | null;
}

/** The rule names squawk reports for one file under one config. */
export function fired(config: string, file: string): Set<string> {
  return new Set(violations(config, file).map((violation) => violation.rule));
}

/** Everything squawk reports for one file under one config. */
export function violations(config: string, file: string): Violation[] {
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
  return parsed.map((violation: unknown) => parseViolation(violation, file));
}

function parseViolation(raw: unknown, file: string): Violation {
  if (typeof raw !== 'object' || raw === null || !('rule_name' in raw) || !('line' in raw) || !('message' in raw)) {
    throw new Error(`squawk gave a violation without rule_name, line and message for ${file}`);
  }
  const { rule_name: rule, line, message } = raw;
  const help = 'help' in raw ? raw.help : null;
  if (typeof rule !== 'string' || typeof line !== 'number' || typeof message !== 'string') {
    throw new Error(`squawk gave a violation with the wrong shape for ${file}`);
  }
  if (help !== null && typeof help !== 'string') {
    throw new Error(`squawk gave a non-string help for ${file}`);
  }
  return { rule, line: line + 1, message, help };
}

/** Every rule folder under `samples/postgres`, in name order. */
export function sampledRules(): string[] {
  return [...new Set(readSamples(SAMPLES_DIR, '.sql').map((sample) => sample.rule))];
}

/**
 * Whether `rule` fires on its own bad sample under `rigor`'s config. A rule
 * with no sample counts as off, so a row can't claim a rule nobody has shown
 * firing.
 */
export function firesOnSample(rule: string, rigor: Rigor): boolean {
  const file = `${SAMPLES_DIR}/${rule}/bad.sql`;
  return existsSync(file) && fired(configFor(rigor), file).has(rule);
}
