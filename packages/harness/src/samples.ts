/**
 * Reads one stack's samples from `samples/<stack>/<rule>/{bad,good}.<ext>`.
 *
 * Every rule folder needs a `bad` sample. `good` is optional. Anything else in
 * the tree throws, so a misnamed sample fails the run instead of being skipped.
 * A stack can take more than one extension, like PowerShell's `.ps1` and
 * `.psm1`, but each kind gets one file.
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
 * `good`. Each extension includes the dot, e.g. `.ts`.
 */
export function readSamples(stackDir: string, ...exts: readonly string[]): Sample[] {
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
    return readRuleFolder(stackDir, entry.name, exts);
  });
}

// Finder drops .DS_Store everywhere. A dotfile is never a sample.
function isHidden(name: string): boolean {
  return name.startsWith('.');
}

function readRuleFolder(stackDir: string, rule: string, exts: readonly string[]): Sample[] {
  const dir = join(stackDir, rule);
  const listed: string[] = readdirSync(dir);
  const files = listed.filter((file) => !isHidden(file)).sort();
  const allowed = KINDS.flatMap((kind) => exts.map((ext) => `${kind}${ext}`));
  const stray = files.filter((file) => !allowed.includes(file));
  if (stray.length > 0) {
    throw new Error(`${dir}: only ${allowed.join(' and ')} belong here, found ${stray.join(', ')}`);
  }
  return KINDS.flatMap((kind) => {
    const ofKind = files.filter((file) => exts.some((ext) => file === `${kind}${ext}`));
    if (ofKind.length > 1) {
      throw new Error(`${dir}: ${ofKind.join(' and ')} are both ${kind} samples. Keep one.`);
    }
    const [file] = ofKind;
    if (file === undefined) {
      if (kind === 'bad') {
        throw new Error(`${dir}: no ${exts.map((ext) => `bad${ext}`).join(' or ')}. Every rule needs code it fires on.`);
      }
      return [];
    }
    const path = `${rule}/${file}`;
    return [{ rule, kind, path, code: readFileSync(join(stackDir, path), 'utf8') }];
  });
}
