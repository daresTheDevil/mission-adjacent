/**
 * Runs the pinned PSScriptAnalyzer on the PowerShell samples, through the same
 * wrapper the installer copies into a repo, so the samples test what ships.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import type { Rigor } from './applicability.js';
import { readSamples } from './samples.js';
import type { Sample } from './samples.js';

// Same depth from src/ and dist/, so this works built or under tsx.
const root = (path: string): string => fileURLToPath(new URL(`../../../${path}`, import.meta.url));

const REPO = root('');
const STACK = 'samples/powershell';
export const SAMPLES_DIR = root(STACK);
const WRAPPER = 'scripts/psscriptanalyzer.ps1';

export function settingsFor(rigor: Rigor): string {
  return `configs/powershell/${rigor}.psd1`;
}

/** One PSScriptAnalyzer finding, as the wrapper's -Json prints it. */
export interface Finding {
  readonly file: string;
  readonly line: number;
  readonly rule: string;
  readonly message: string;
}

/** A sample folder is the rule name without PSScriptAnalyzer's `PS` prefix. */
export function ruleOf(folder: string): string {
  return `PS${folder}`;
}

/** The other way. Throws on a name without the prefix, like a parse error's ID. */
export function folderOf(rule: string): string {
  if (!rule.startsWith('PS')) {
    throw new Error(`${rule} isn't a PSScriptAnalyzer rule name, so it has no sample folder`);
  }
  return rule.slice('PS'.length);
}

export function readPowerShellSamples(): Sample[] {
  return readSamples(SAMPLES_DIR, '.ps1', '.psm1');
}

function pwsh(args: readonly string[]): { status: number | null; stdout: string; stderr: string } {
  const run = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', ...args], { cwd: REPO, encoding: 'utf8' });
  if (run.error !== undefined) {
    throw run.error;
  }
  return run;
}

/** Everything PSScriptAnalyzer reports on a repo path under one rigor's settings, freeze ignored. */
export function lint(rigor: Rigor, path: string): Finding[] {
  const run = pwsh(['-File', WRAPPER, '-All', '-Json', '-Settings', settingsFor(rigor), '-Path', path]);
  // 1 means it found problems. Anything else means it didn't run.
  if (run.status !== 0 && run.status !== 1) {
    throw new Error(`${WRAPPER} -All exited ${String(run.status)}: ${run.stderr}`);
  }
  return parseFindings(run.stdout);
}

/** The wrapper itself, which every PowerShell repo lints as its own code. */
export const WRAPPER_PATH = WRAPPER;

/** Findings per sample path, `<rule>/<kind>.ps1` or `.psm1`, under one rigor's settings. */
export function lintSamples(rigor: Rigor): Map<string, Finding[]> {
  const byPath = new Map<string, Finding[]>();
  for (const finding of lint(rigor, STACK)) {
    if (!finding.file.startsWith(`${STACK}/`)) {
      throw new Error(`${WRAPPER} reported a file outside the samples: ${finding.file}`);
    }
    const path = finding.file.slice(STACK.length + 1);
    byPath.set(path, [...(byPath.get(path) ?? []), finding]);
  }
  return byPath;
}

function parseFindings(json: string): Finding[] {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed)) {
    throw new Error(`${WRAPPER} -Json didn't print a list`);
  }
  const items: readonly unknown[] = parsed;
  return items.map((raw) => {
    if (typeof raw !== 'object' || raw === null || !('file' in raw) || !('line' in raw) || !('rule' in raw) || !('message' in raw)) {
      throw new Error(`${WRAPPER} -Json printed a finding without file, line, rule and message`);
    }
    const { file, line, rule, message } = raw;
    if (typeof file !== 'string' || typeof line !== 'number' || typeof rule !== 'string' || typeof message !== 'string') {
      throw new Error(`${WRAPPER} -Json printed a finding with the wrong types`);
    }
    return { file, line, rule, message };
  });
}

/** The rules a settings file runs, as PowerShell itself reads it. */
export function includedRules(rigor: Rigor): string[] {
  const script = `(Import-PowerShellDataFile -LiteralPath '${settingsFor(rigor)}').IncludeRules | ConvertTo-Json -AsArray`;
  const run = pwsh(['-Command', script]);
  if (run.status !== 0) {
    throw new Error(`couldn't read IncludeRules from ${settingsFor(rigor)}: ${run.stderr}`);
  }
  const parsed: unknown = JSON.parse(run.stdout);
  if (!Array.isArray(parsed) || !parsed.every((rule) => typeof rule === 'string')) {
    throw new Error(`${settingsFor(rigor)} IncludeRules isn't a list of names`);
  }
  return parsed as string[];
}

/** The sample folders whose bad sample fires its rule under a rigor. */
export function firingFolders(rigor: Rigor): Set<string> {
  const findings = lintSamples(rigor);
  const bad = readPowerShellSamples().filter((sample) => sample.kind === 'bad');
  const fires = (sample: Sample): boolean =>
    (findings.get(sample.path) ?? []).some((finding) => finding.rule === ruleOf(sample.rule));
  return new Set(bad.filter(fires).map((sample) => sample.rule));
}
