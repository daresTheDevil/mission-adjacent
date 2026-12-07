/**
 * Runs the pinned golangci-lint on the Go samples. Each sample goes into its
 * own package in a scratch module, so a bad and a good sample in one folder
 * can't see each other's declarations.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Layer, Rigor } from './applicability.js';
import { requiredFolders } from './go-config.js';
import { readSamples } from './samples.js';
import type { Sample } from './samples.js';

// Same depth from src/ and dist/, so this works built or under tsx.
const root = (path: string): string => fileURLToPath(new URL(`../../../${path}`, import.meta.url));

export const SAMPLES_DIR = root('samples/go');
export const GAMING_SAMPLES_DIR = root('samples/go-gaming');
const MODFILE = root('configs/go/golangci-lint.mod');
const SUMFILE = root('configs/go/golangci-lint.sum');
const COMPOSE = root('scripts/compose-golangci.sh');
/** golangci-lint's main plus mission-adjacent's analyzers, installed as mission-adjacent/_lint/. */
const LINT_SOURCE = root('configs/go/lint');
const LINT_DIR = 'mission-adjacent/_lint';
const DSL = 'github.com/quasilyte/go-ruleguard/dsl';
/** Every ruleguard file a config can name. The installer copies them to mission-adjacent/. */
const RULES_FILES = ['rules.go', 'rules-gaming.go'];

const rulesPath = (file: string): string => root(`configs/go/${file}`);

/** The config the installer writes for a rigor and layers, before the freeze line. */
export function configText(rigor: Rigor, layers: readonly Layer[] = []): string {
  const run = spawnSync('bash', [COMPOSE, root(`configs/go/${rigor}.golangci.yml`), ...layers], { encoding: 'utf8' });
  if (run.error !== undefined) {
    throw run.error;
  }
  if (run.status !== 0) {
    throw new Error(`compose-golangci.sh ${rigor} ${layers.join(' ')} failed: ${run.stderr}`);
  }
  return run.stdout;
}

/** The sample folders a config's text needs: one per linter or rule it runs. */
export function foldersFor(config: string): string[] {
  return requiredFolders(enabledLinters(config), config, ruleguardSource(config));
}

/** The ruleguard files a config's `rules:` line names, concatenated. */
export function ruleguardSource(yaml: string): string {
  const line = /^\s+rules: (\S+)$/m.exec(yaml)?.[1];
  if (line === undefined) {
    return '';
  }
  return line
    .split(',')
    .map((path) => {
      const file = /^\$\{config-path\}\/mission-adjacent\/([a-z-]+\.go)$/.exec(path)?.[1];
      if (file === undefined || !RULES_FILES.includes(file)) {
        throw new Error(`ruleguard rules: '${path}' isn't a file in configs/go/`);
      }
      return readFileSync(rulesPath(file), 'utf8');
    })
    .join('\n');
}

export interface Issue {
  readonly linter: string;
  readonly text: string;
  readonly line: number;
}

/**
 * A sample folder is `<linter>` or `<linter>-<rule>`, like `gosec-G115`. A
 * ruleguard rule is `ruleguard-<rule>`. gocritic reports it, and the text
 * starts `ruleguard: <rule>:` because each message in rules.go starts with
 * its rule's name.
 */
export interface Target {
  readonly linter: string;
  readonly rule: string | undefined;
}

export function targetOf(folder: string): Target {
  const dash = folder.indexOf('-');
  if (dash === -1) {
    return { linter: folder, rule: undefined };
  }
  const linter = folder.slice(0, dash);
  const rule = folder.slice(dash + 1);
  if (linter === 'ruleguard') {
    return { linter: 'gocritic', rule: `ruleguard: ${rule}` };
  }
  return { linter, rule };
}

/** golangci-lint puts a sub-rule first in the text: `G115: ...`, `shadow: ...`. */
export function hits(target: Target, issue: Pick<Issue, 'linter' | 'text'>): boolean {
  if (issue.linter !== target.linter) {
    return false;
  }
  return target.rule === undefined || issue.text.startsWith(`${target.rule}:`);
}

// golangci-lint's cache doesn't see the rules files, so a changed one would
// report the old rules. One cache per version of them.
function cacheDir(): string {
  const hash = createHash('sha256');
  for (const file of RULES_FILES) {
    hash.update(readFileSync(rulesPath(file)));
  }
  return join(tmpdir(), 'ma-golangci-cache', hash.digest('hex').slice(0, 16));
}

function golangci(cwd: string, args: string[]): string {
  // The same command the installer tells a repo to run.
  const run = spawnSync('go', ['run', '-mod=readonly', `-modfile=${MODFILE}`, `./${LINT_DIR}`, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GOLANGCI_LINT_CACHE: cacheDir(), GOWORK: 'off' },
  });
  if (run.error !== undefined) {
    throw run.error;
  }
  if (run.status === 0) {
    return run.stdout;
  }
  // go run exits 1 whatever golangci-lint exits with, and prints the real
  // status. No status line means go run itself failed.
  const status = /^exit status (\d+)$/m.exec(run.stderr)?.[1];
  // 1 means it found issues. Anything else means it didn't run.
  if (status !== '1') {
    throw new Error(`golangci-lint ${args[0] ?? ''} exited ${status ?? 'before starting'}: ${run.stderr}`);
  }
  return run.stdout;
}

/** The dsl requirement and its go.sum lines, from the pinned golangci-lint's own module files. */
function dslRequirement(): { require: string; sum: string } {
  const version = new RegExp(`^\\s+${DSL.replaceAll('.', '\\.')} (v\\S+)`, 'm').exec(readFileSync(MODFILE, 'utf8'))?.[1];
  if (version === undefined) {
    throw new Error(`${MODFILE} doesn't require ${DSL}`);
  }
  const sum = readFileSync(SUMFILE, 'utf8')
    .split('\n')
    .filter((line) => line.startsWith(`${DSL} ${version} `) || line.startsWith(`${DSL} ${version}/go.mod `));
  if (sum.length !== 2) {
    throw new Error(`${SUMFILE} doesn't have both lines for ${DSL} ${version}`);
  }
  return { require: `${DSL} ${version}`, sum: `${sum.join('\n')}\n` };
}

/** The linters a config turns on, as golangci-lint itself reads it. */
export function enabledLinters(config: string): string[] {
  const dir = scratchModule([], config);
  let out: string;
  try {
    out = golangci(dir, ['linters', '--json']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const parsed: unknown = JSON.parse(out);
  if (typeof parsed !== 'object' || parsed === null || !('Enabled' in parsed)) {
    throw new Error(`golangci-lint linters gave no Enabled list for ${config}`);
  }
  const enabled = asList(parsed.Enabled, `golangci-lint linters' Enabled for ${config}`);
  return enabled.map((linter) => {
    if (typeof linter !== 'object' || linter === null || !('name' in linter) || typeof linter.name !== 'string') {
      throw new Error(`golangci-lint linters gave a linter with no name for ${config}`);
    }
    return linter.name;
  });
}

/** Laid out the way the installer leaves a repo: `config`, the text, at the top, rules under mission-adjacent/. */
function scratchModule(samples: readonly Sample[], config: string): string {
  // Real path, since golangci-lint reports macOS's /var as /private/var.
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ma-go-samples-')));
  const dsl = dslRequirement();
  writeFileSync(join(dir, 'go.mod'), `module mission-adjacent/samples\n\ngo 1.26\n\nrequire ${dsl.require}\n`);
  writeFileSync(join(dir, 'go.sum'), dsl.sum);
  writeFileSync(join(dir, '.golangci.yml'), config);
  mkdirSync(join(dir, 'mission-adjacent'));
  for (const file of RULES_FILES) {
    copyFileSync(rulesPath(file), join(dir, 'mission-adjacent', file));
  }
  cpSync(LINT_SOURCE, join(dir, LINT_DIR), { recursive: true });
  for (const sample of samples) {
    const pkg = join(dir, sample.rule, sample.kind);
    mkdirSync(pkg, { recursive: true });
    writeFileSync(join(pkg, `${sample.kind}.go`), sample.code);
  }
  return dir;
}

/** Issues per sample path, `<rule>/<kind>.go`, under one config's text. */
export function lintSamples(samples: readonly Sample[], config: string): Map<string, Issue[]> {
  const dir = scratchModule(samples, config);
  try {
    const report = join(dir, 'report.json');
    golangci(dir, ['run', '--path-mode=abs', `--output.json.path=${report}`, './...']);
    return issuesByPath(dir, readFileSync(report, 'utf8'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Core and gaming samples together. Folder names are unique across both. */
export function allSamples(): Sample[] {
  const samples = [...readSamples(SAMPLES_DIR, '.go'), ...readSamples(GAMING_SAMPLES_DIR, '.go')];
  const seen = new Set<string>();
  for (const sample of samples.filter((s) => s.kind === 'bad')) {
    if (seen.has(sample.rule)) {
      throw new Error(`samples/go/${sample.rule} and samples/go-gaming/${sample.rule} both exist`);
    }
    seen.add(sample.rule);
  }
  return samples;
}

/** The sample folders whose bad sample fires its linter or rule under a rigor and layers. */
export function firingFolders(rigor: Rigor, layers: readonly Layer[] = []): Set<string> {
  const bad = allSamples().filter((sample) => sample.kind === 'bad');
  const issues = lintSamples(bad, configText(rigor, layers));
  const fires = (sample: Sample): boolean =>
    (issues.get(sample.path) ?? []).some((issue) => hits(targetOf(sample.rule), issue));
  return new Set(bad.filter(fires).map((sample) => sample.rule));
}

function issuesByPath(dir: string, json: string): Map<string, Issue[]> {
  const parsed: unknown = JSON.parse(json);
  if (typeof parsed !== 'object' || parsed === null || !('Issues' in parsed)) {
    throw new Error('golangci-lint gave a report with no Issues');
  }
  const list = asList(parsed.Issues, "golangci-lint's Issues");
  const byPath = new Map<string, Issue[]>();
  for (const raw of list) {
    const { path, issue } = parseIssue(dir, raw);
    byPath.set(path, [...(byPath.get(path) ?? []), issue]);
  }
  return byPath;
}

function parseIssue(dir: string, raw: unknown): { path: string; issue: Issue } {
  if (typeof raw !== 'object' || raw === null || !('FromLinter' in raw) || !('Text' in raw) || !('Pos' in raw)) {
    throw new Error('golangci-lint gave an issue without FromLinter, Text and Pos');
  }
  const { FromLinter: linter, Text: text, Pos: pos } = raw;
  if (typeof linter !== 'string' || typeof text !== 'string' || typeof pos !== 'object' || pos === null || !('Filename' in pos)) {
    throw new Error('golangci-lint gave an issue with the wrong shape');
  }
  if (typeof pos.Filename !== 'string' || !('Line' in pos) || typeof pos.Line !== 'number') {
    throw new Error('golangci-lint gave an issue with no file name or line');
  }
  // <rule>/<kind>/<kind>.go in the scratch module back to <rule>/<kind>.go.
  const [rule, , file, ...rest] = relative(dir, pos.Filename).split('/');
  if (rule === undefined || file === undefined || rest.length > 0) {
    throw new Error(`golangci-lint reported a file outside the samples: ${pos.Filename}`);
  }
  return { path: `${rule}/${file}`, issue: { linter, text, line: pos.Line } };
}

/** golangci-lint writes null for an empty list. */
function asList(value: unknown, what: string): readonly unknown[] {
  if (value === null) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new Error(`${what} isn't a list`);
  }
  const items: readonly unknown[] = value;
  return items;
}
