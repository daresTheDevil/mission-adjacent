/**
 * Reads one stack's samples from `samples/<stack>/<rule>/{bad,good}.<ext>`.
 *
 * Every rule folder needs a `bad` sample. `good` is optional. Anything else in
 * the tree throws, so a misnamed sample fails the run instead of being skipped.
 */
import { readdirSync, readFileSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { join } from 'node:path';

export type SampleKind = 'bad' | 'good';

export interface Sample {
  /** The rule folder's name. A `bad` sample has to fire this rule. */
  readonly rule: string;
  readonly kind: SampleKind;
  /** `<rule>/<kind><ext>`, relative to the stack folder. */
  readonly path: string;
  readonly code: string;
}

const KINDS: readonly SampleKind[] = ['bad', 'good'];

/**
 * Every sample under `stackDir`, rule folders in name order, `bad` before
 * `good`. `ext` includes the dot, e.g. `.ts`.
 */
export function readSamples(stackDir: string, ext: string): Sample[] {
  const listed: Dirent[] = readdirSync(stackDir, { withFileTypes: true });
  const entries = listed
    .filter((entry) => !isHidden(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (entries.length === 0) {
    throw new Error(`${stackDir}: no rule folders`);
  }
  return entries.flatMap((entry) => {
    if (!entry.isDirectory()) {
      throw new Error(`${join(stackDir, entry.name)}: expected a rule folder`);
    }
    return readRuleFolder(stackDir, entry.name, ext);
  });
}

// Finder drops .DS_Store everywhere. A dotfile is never a sample.
function isHidden(name: string): boolean {
  return name.startsWith('.');
}

function readRuleFolder(stackDir: string, rule: string, ext: string): Sample[] {
  const dir = join(stackDir, rule);
  const listed: string[] = readdirSync(dir);
  const files = listed.filter((file) => !isHidden(file));
  const allowed = KINDS.map((kind) => `${kind}${ext}`);
  const stray = files.filter((file) => !allowed.includes(file));
  if (stray.length > 0) {
    throw new Error(`${dir}: only ${allowed.join(' and ')} belong here, found ${stray.join(', ')}`);
  }
  if (!files.includes(`bad${ext}`)) {
    throw new Error(`${dir}: no bad${ext}. Every rule needs code it fires on.`);
  }
  return KINDS.filter((kind) => files.includes(`${kind}${ext}`)).map((kind) => {
    const path = `${rule}/${kind}${ext}`;
    return { rule, kind, path, code: readFileSync(join(stackDir, path), 'utf8') };
  });
}
