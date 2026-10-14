/**
 * check-suppressions: fail CI when `eslint-suppressions.json` grows.
 *
 *   tsx src/check-suppressions.ts --base origin/main [--file eslint-suppressions.json]
 *
 * Run from the directory ESLint runs in, since the file's paths are relative to
 * it. CI needs the base branch fetched (`fetch-depth: 0` on actions/checkout).
 * No file on the base branch means this is the change that adopts
 * suppressions, and a person reviews that one.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, sep } from 'node:path';
import { parseArgs } from 'node:util';

import { findGrowth, parseRenames, parseSuppressions } from './suppressions.js';

function git(args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

/**
 * The file as it is on `base`, or null if it isn't there. Any other git error
 * throws, so a bad path or ref fails the check instead of passing it.
 */
function baseText(base: string, file: string): string | null {
  try {
    git(['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
  } catch {
    throw new Error(`${base} isn't a commit here. Fetch the base branch first.`);
  }
  const root = git(['rev-parse', '--show-toplevel']).trim();
  const fromRoot = relative(root, realpathSync(file)).split(sep).join('/');
  if (fromRoot.startsWith('../') || isAbsolute(fromRoot)) {
    throw new Error(`${file} is outside the repository at ${root}.`);
  }
  if (git(['ls-tree', '--full-tree', '--name-only', base, '--', fromRoot]).trim() === '') {
    return null;
  }
  return git(['show', `${base}:${fromRoot}`]);
}

function main(): number {
  const { values } = parseArgs({
    options: {
      base: { type: 'string' },
      file: { type: 'string', default: 'eslint-suppressions.json' },
    },
  });
  const { base, file } = values;
  if (base === undefined) {
    console.error('Usage: check-suppressions --base <ref> [--file <path>]');
    return 2;
  }
  if (!existsSync(file)) {
    console.log(`No ${file}. Nothing suppressed, nothing to check.`);
    return 0;
  }
  const before = baseText(base, file);
  if (before === null) {
    console.log(`${file} is new on this branch. Review it by hand.`);
    return 0;
  }
  const renames = parseRenames(git(['diff', '--name-status', '-M', `${base}...HEAD`, '--relative']));
  const growth = findGrowth(
    parseSuppressions(before, `${base}:${file}`),
    parseSuppressions(readFileSync(file, 'utf8'), file),
    renames,
  );
  if (growth.length === 0) {
    console.log(`${file}: no counts went up against ${base}.`);
    return 0;
  }
  console.error(`${file}: suppressed counts went up against ${base}. Fix the new violations instead.`);
  for (const { file: path, rule, before: was, after } of growth) {
    console.error(`  ${path}  ${rule}  ${was} -> ${after}`);
  }
  return 1;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
