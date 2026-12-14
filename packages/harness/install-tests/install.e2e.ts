/**
 * install.sh against scratch repos, from a release folder built the way a real
 * release is. Misses the real `gh release download`: the gh here is a stub that
 * only fails, to prove those failures leave the repo alone.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { beforeAll, describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const VERSION = (JSON.parse(readFileSync(join(ROOT, 'packages/eslint-config-mission-adjacent/package.json'), 'utf8')) as {
  version: string;
}).version;
const TAG = `v${VERSION}`;

let release = '';

beforeAll(() => {
  release = join(mkdtempSync(join(tmpdir(), 'ma-release-')), 'release');
  execFileSync(join(ROOT, 'scripts/build-release.sh'), ['--unreleased', TAG, release], { stdio: 'pipe' });
});

interface Run {
  readonly status: number;
  readonly out: string;
}

function sh(dir: string, command: string, args: string[], env: NodeJS.ProcessEnv = process.env): Run {
  const run = spawnSync(command, args, { cwd: dir, env, encoding: 'utf8' });
  if (run.error) throw run.error;
  return { status: run.status ?? -1, out: `${run.stdout}${run.stderr}` };
}

function git(dir: string, ...args: string[]): string {
  return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    cwd: dir,
    encoding: 'utf8',
  });
}

function commitAll(dir: string, message: string): void {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', message);
}

interface Shape {
  /** Has a package.json, so it's a TypeScript target. */
  readonly typescript?: boolean;
  /** eslint.config.mjs already imports mission-adjacent.eslint.mjs. */
  readonly wired?: boolean;
  /** src/index.ts breaks a few rules. */
  readonly violations?: boolean;
  readonly files?: Readonly<Record<string, string>>;
  /** Extra top-level fields for package.json. */
  readonly pkg?: Readonly<Record<string, unknown>>;
}

function scratch(shape: Shape = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'ma-target-'));
  git(dir, 'init', '-q');
  const files: Record<string, string> = { '.gitignore': 'node_modules/\n', ...shape.files };
  if (shape.typescript === true) {
    files['package.json'] = `${JSON.stringify(
      {
        name: 'target',
        private: true,
        type: 'module',
        devDependencies: { eslint: '^10.4.1', typescript: '^6.0.3' },
        ...shape.pkg,
      },
      null,
      2,
    )}\n`;
    files['tsconfig.json'] = '{ "compilerOptions": { "strict": true, "module": "nodenext", "noEmit": true }, "include": ["src"] }\n';
    files['src/index.ts'] ??=
      shape.violations === true
        ? 'export function spin(x: number): number {\n  let n = x;\n  while (true) {\n    n++;\n  }\n}\n'
        : 'export const answer = 42;\n';
  }
  if (shape.wired === true) {
    files['eslint.config.mjs'] =
      "import missionAdjacent from './mission-adjacent.eslint.mjs';\n\n" +
      "export default [...missionAdjacent, { ignores: ['*.mjs'] }];\n";
  }
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  commitAll(dir, 'init');
  return dir;
}

function install(dir: string, args: string[], env?: NodeJS.ProcessEnv): Run {
  return sh(dir, 'bash', [join(release, 'install.sh'), TAG, ...args], env);
}

const fromRelease = (): string[] => ['--from', release];

// What build-release.sh puts in lint-main.go: one sha256 over both rules files.
function rulesSum(releaseDir: string): string {
  const hash = createHash('sha256');
  for (const file of ['rules.go', 'rules-gaming.go']) hash.update(readFileSync(join(releaseDir, file)));
  return hash.digest('hex');
}

function read(dir: string, path: string): string {
  return readFileSync(join(dir, path), 'utf8');
}

function firstLine(dir: string, path: string): string {
  return read(dir, path).split('\n')[0]!;
}

/** The failure left no trace: same commit, nothing changed or added. */
function expectUntouched(dir: string, head: string): void {
  expect(git(dir, 'rev-parse', 'HEAD')).toBe(head);
  expect(git(dir, 'status', '--porcelain')).toBe('');
}

/** A bin folder with stubs that shadow real commands. */
function stubs(scripts: Readonly<Record<string, string>>): NodeJS.ProcessEnv {
  const bin = mkdtempSync(join(tmpdir(), 'ma-bin-'));
  for (const [name, body] of Object.entries(scripts)) {
    writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  }
  return { ...process.env, PATH: `${bin}:${process.env.PATH ?? ''}` };
}

/**
 * PATH with pwsh gone and everything else kept. Dropping pwsh's folder isn't enough: on
 * Ubuntu that's /usr/bin, and bash and git go with it.
 */
function withoutPwsh(): NodeJS.ProcessEnv {
  const dirs = (process.env.PATH ?? '').split(':').map((dir) => {
    if (!existsSync(join(dir, 'pwsh'))) return dir;
    const copy = mkdtempSync(join(tmpdir(), 'ma-nopwsh-'));
    for (const name of readdirSync(dir)) {
      if (name !== 'pwsh') symlinkSync(join(dir, name), join(copy, name));
    }
    return copy;
  });
  return { ...process.env, PATH: dirs.join(':') };
}

const PNPM = execFileSync('sh', ['-c', 'command -v pnpm'], { encoding: 'utf8' }).trim();

/** A pnpm that fails only on install, which is after the installer has written everything else. */
function failingPnpmInstall(first = ''): NodeJS.ProcessEnv {
  return stubs({
    pnpm: `if [ "$1" = install ]; then ${first}echo "ERR_PNPM_FETCH simulated" >&2; exit 1; fi\nexec "${PNPM}" "$@"`,
  });
}

describe('a new repo', () => {
  it('installs baseline', () => {
    const dir = scratch({ typescript: true });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);

    const stamp = `mission-adjacent ${TAG} baseline`;
    expect(read(dir, 'mission-adjacent/STAMP')).toBe(`${stamp}\n`);
    expect(firstLine(dir, '.squawk.toml')).toBe(`# ${stamp}`);
    expect(read(dir, '.squawk.toml')).not.toContain('included_rules');
    expect(firstLine(dir, 'mission-adjacent.eslint.mjs')).toBe(`// ${stamp}`);
    expect(read(dir, 'mission-adjacent.eslint.mjs')).not.toContain('loud');
    expect(read(dir, 'mission-adjacent.eslint.mjs')).not.toContain('gaming');

    const pkg = JSON.parse(read(dir, 'package.json')) as { devDependencies: Record<string, string> };
    expect(pkg.devDependencies['eslint-config-mission-adjacent']).toMatch(/^file:mission-adjacent\//);
    expect(pkg.devDependencies['squawk-cli']).toBe('2.70.0');
    expect(read(dir, 'pnpm-workspace.yaml')).toContain("'typescript-eslint': '");
    expect(sh(dir, 'pnpm', ['exec', 'squawk', '--version']).out).toContain('2.70.0');
  });

  it('installs strict', () => {
    const dir = scratch({ typescript: true });
    const run = install(dir, ['--rigor', 'strict', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(firstLine(dir, 'mission-adjacent.eslint.mjs')).toBe(`// mission-adjacent ${TAG} strict`);
    expect(read(dir, 'mission-adjacent.eslint.mjs')).toContain('...loud,');
    expect(read(dir, '.squawk.toml')).toContain('included_rules');
  });

  it('copies only the Postgres config when there is no package.json', () => {
    const dir = scratch();
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(existsSync(join(dir, '.squawk.toml'))).toBe(true);
    expect(existsSync(join(dir, 'mission-adjacent.eslint.mjs'))).toBe(false);
    expect(run.out).toContain('Install squawk 2.70.0 yourself');
  });

  it('installs when .gitignore un-ignores the tarballs', () => {
    // git check-ignore -v exits 0 on a matching ! pattern too.
    const dir = scratch({ typescript: true, files: { '.gitignore': 'node_modules/\n*.tgz\n!mission-adjacent/*.tgz\n' } });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(sh(dir, 'git', ['status', '--porcelain', '--untracked-files=all']).out).toMatch(
      /^\?\? mission-adjacent\/eslint-plugin-mission-adjacent-.*\.tgz$/m,
    );
  });
});

describe('a pnpm 10 repo with overrides in package.json', () => {
  // pnpm 10 skips pnpm-workspace.yaml's overrides when package.json has its own.
  it('adds the pins next to them', () => {
    const dir = scratch({
      typescript: true,
      pkg: { packageManager: 'pnpm@10.15.1', pnpm: { overrides: { 'is-number': '^7.0.0' } } },
    });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);

    const pkg = JSON.parse(read(dir, 'package.json')) as { pnpm: { overrides: Record<string, string> } };
    expect(pkg.pnpm.overrides['is-number']).toBe('^7.0.0');
    expect(pkg.pnpm.overrides['eslint-plugin-mission-adjacent']).toMatch(/^file:mission-adjacent\//);
    expect(existsSync(join(dir, 'pnpm-workspace.yaml'))).toBe(false);
  });
});

describe('a layer', () => {
  it('installs gaming at baseline', () => {
    const dir = scratch({ typescript: true });
    const run = install(dir, ['--rigor', 'baseline', '--layer', 'gaming', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);

    const stamp = `mission-adjacent ${TAG} baseline layers=gaming`;
    expect(read(dir, 'mission-adjacent/STAMP')).toBe(`${stamp}\n`);
    expect(firstLine(dir, '.squawk.toml')).toBe(`# ${stamp}`);
    const eslint = read(dir, 'mission-adjacent.eslint.mjs');
    expect(firstLine(dir, 'mission-adjacent.eslint.mjs')).toBe(`// ${stamp}`);
    expect(eslint).toContain("import missionAdjacent, { gaming } from 'eslint-config-mission-adjacent';");
    expect(eslint).toContain('...gaming,');
    expect(eslint).not.toContain('loud');
  });

  it('installs gaming at strict, after loud', () => {
    const dir = scratch({ typescript: true });
    const run = install(dir, ['--rigor', 'strict', '--layer=gaming', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    const eslint = read(dir, 'mission-adjacent.eslint.mjs');
    expect(eslint).toContain("import missionAdjacent, { gaming, loud } from 'eslint-config-mission-adjacent';");
    expect(eslint).toMatch(/\.\.\.loud,\n {2}\.\.\.gaming,/);
  });

  it('is kept by a rerun without --layer, even one that changes the rigor', () => {
    const dir = scratch({ typescript: true });
    expect(install(dir, ['--rigor', 'baseline', '--layer', 'gaming', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');

    const run = install(dir, ['--rigor', 'strict', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(read(dir, 'mission-adjacent/STAMP')).toBe(`mission-adjacent ${TAG} strict layers=gaming\n`);
    expect(read(dir, 'mission-adjacent.eslint.mjs')).toContain('...gaming,');
  });

  it('changes nothing on a rerun with the same tag, rigor and layers', () => {
    const dir = scratch({ typescript: true, wired: true, violations: true });
    expect(install(dir, ['--rigor', 'baseline', '--layer', 'gaming', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    const again = install(dir, fromRelease());
    expect(again.status, again.out).toBe(0);
    expect(git(dir, 'status', '--porcelain')).toBe('');
  });

  it('comes off with --layer none', () => {
    const dir = scratch({ typescript: true });
    expect(install(dir, ['--rigor', 'baseline', '--layer', 'gaming', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');

    const run = install(dir, ['--layer', 'none', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(read(dir, 'mission-adjacent/STAMP')).toBe(`mission-adjacent ${TAG} baseline\n`);
    expect(read(dir, 'mission-adjacent.eslint.mjs')).not.toContain('gaming');
  });
});

describe('a rerun', () => {
  it('keeps a rigor set by hand in the stamp', () => {
    const dir = scratch({ typescript: true });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    writeFileSync(join(dir, 'mission-adjacent/STAMP'), `mission-adjacent ${TAG} strict\n`);
    commitAll(dir, 'go strict');

    const run = install(dir, fromRelease());
    expect(run.status, run.out).toBe(0);
    expect(read(dir, 'mission-adjacent.eslint.mjs')).toContain('...loud,');
    expect(read(dir, '.squawk.toml')).toContain('included_rules');
  });
});

/** A Go module with one dependency, from a local folder so the test needs no network. */
const GO_MODULE: Readonly<Record<string, string>> = {
  'go.mod': 'module example.com/svc\n\ngo 1.24\n\nrequire example.com/dep v0.0.0\n\nreplace example.com/dep => ./dep\n',
  'main.go': 'package main\n\nimport "example.com/dep"\n\nfunc main() { _ = dep.N }\n',
  'dep/go.mod': 'module example.com/dep\n\ngo 1.24\n',
  'dep/dep.go': 'package dep\n\nconst N = 1\n',
};

/** golangci-lint plus mission-adjacent's analyzers, built from the copy the installer writes. */
const GOLANGCI_LINT = './mission-adjacent/_lint';

const goEnv = (): NodeJS.ProcessEnv => ({ ...process.env, GOFLAGS: '', GOPROXY: 'off', GOTOOLCHAIN: 'local' });

// The ruleguard rules import this, so the installer adds it to the repo's go.mod.
const DSL = 'github.com/quasilyte/go-ruleguard/dsl';
const DSL_VERSION = /^\s+github\.com\/quasilyte\/go-ruleguard\/dsl (v\S+)/m.exec(
  readFileSync(join(ROOT, 'configs/go/golangci-lint.mod'), 'utf8'),
)?.[1];

describe('a Go module', () => {
  // Any vendor/ folder turns on Go's vendoring, and with a dependency every build fails.
  it('installs next to a dependency and go build still passes', () => {
    const dir = scratch({ typescript: true, files: GO_MODULE });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(existsSync(join(dir, 'vendor'))).toBe(false);
    const build = sh(dir, 'go', ['build', './...'], goEnv());
    expect(build.status, build.out).toBe(0);
  });

  it('installs baseline, and the pinned golangci-lint runs clean on it', () => {
    const dir = scratch({ files: GO_MODULE });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);

    expect(firstLine(dir, '.golangci.yml')).toBe(`# mission-adjacent ${TAG} baseline`);
    expect(read(dir, '.golangci.yml')).toContain('# mission-adjacent go baseline');
    expect(read(dir, '.golangci.yml')).not.toContain('- mnd');
    expect(read(dir, 'golangci-lint.mod')).toBe(read(release, 'golangci-lint.mod'));
    expect(read(dir, 'golangci-lint.sum')).toBe(read(release, 'golangci-lint.sum'));
    expect(read(dir, 'mission-adjacent/rules.go')).toBe(`// mission-adjacent ${TAG} baseline\n${read(release, 'rules.go')}`);
    expect(read(dir, 'mission-adjacent/_lint/main.go')).toBe(`// mission-adjacent ${TAG} baseline\n${read(release, 'lint-main.go')}`);
    expect(existsSync(join(dir, 'mission-adjacent/_lint/norecursion.go'))).toBe(true);
    expect(read(dir, 'go.mod')).toContain(`${DSL} ${DSL_VERSION}\n`);
    expect(read(dir, 'go.sum')).toContain(`${DSL} ${DSL_VERSION} h1:`);
    expect(read(dir, 'go.sum')).toContain(`${DSL} ${DSL_VERSION}/go.mod h1:`);
    const command = `env GOWORK=off go run -mod=readonly -modfile=golangci-lint.mod ${GOLANGCI_LINT}`;
    expect(run.out).toContain(`${command} run ./...`);

    const [program = 'env', ...args] = command.split(' ');
    const lint = sh(dir, program, [...args, 'run', './...'], goEnv());
    expect(lint.status, lint.out).toBe(0);
  });

  // go tool refuses any repo with vendor/, which is why the command is go run.
  it('installs into a repo that vendors its dependencies, and the lint runs', () => {
    const dir = scratch({ files: GO_MODULE });
    const vendor = sh(dir, 'go', ['mod', 'vendor'], goEnv());
    expect(vendor.status, vendor.out).toBe(0);
    commitAll(dir, 'vendor');

    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    const lint = sh(dir, 'go', ['run', '-mod=readonly', '-modfile=golangci-lint.mod', GOLANGCI_LINT, 'run', './...'], goEnv());
    expect(lint.status, lint.out).toBe(0);
    expect(read(dir, 'vendor/modules.txt')).toContain('example.com/dep');
    // The new requirement has to be vendored too, or every build fails.
    expect(read(dir, 'vendor/modules.txt')).toContain(`# ${DSL} ${DSL_VERSION}\n## explicit`);
    const build = sh(dir, 'go', ['build', './...'], goEnv());
    expect(build.status, build.out).toBe(0);
  });

  // go mod tidy skips dot folders. With the rules in one it drops the
  // requirement, and the next lint can't load them.
  it('keeps the rules through go mod tidy, and they flag a goto', () => {
    const dir = scratch({ files: GO_MODULE });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    writeFileSync(join(dir, 'jump.go'), GOTO);
    const tidy = sh(dir, 'go', ['mod', 'tidy'], goEnv());
    expect(tidy.status, tidy.out).toBe(0);
    expect(read(dir, 'go.mod')).toContain(`${DSL} ${DSL_VERSION}`);
    // _lint imports golangci-lint, and tidy mustn't see it.
    expect(read(dir, 'go.mod')).not.toContain('golangci');
    const build = sh(dir, 'go', ['build', './...'], goEnv());
    expect(build.status, build.out).toBe(0);
    const lint = golangciLint(dir);
    expect(lint.status, lint.out).toBe(1);
    expect(lint.out).toContain('jump.go:7:3: ruleguard: noGoto:');
  });

  it('builds the hash of the rules files into the wrapper', () => {
    expect(read(release, 'lint-main.go')).toContain(`const rulesSum = "${rulesSum(release)}"\n`);
    expect(read(join(ROOT, 'configs/go/lint'), 'main.go')).toContain('const rulesSum = "unreleased"\n');
  });

  // golangci-lint's cache doesn't read the rules files. The hash in the
  // wrapper changes its binary, and so the cache salt, with no cache clean.
  it('misses a warm lint cache when a rerun changes the rules', () => {
    const old = mkdtempSync(join(tmpdir(), 'ma-release-old-'));
    cpSync(release, old, { recursive: true });
    writeFileSync(join(old, 'rules.go'), read(old, 'rules.go').replace('`noGoto: ', '`noGoto: OLD '));
    writeFileSync(join(old, 'lint-main.go'), read(old, 'lint-main.go').replace(rulesSum(release), rulesSum(old)));
    const env = { ...goEnv(), GOLANGCI_LINT_CACHE: mkdtempSync(join(tmpdir(), 'ma-golangci-cache-')) };
    const lint = (dir: string): Run =>
      sh(dir, 'go', ['run', '-mod=readonly', '-modfile=golangci-lint.mod', GOLANGCI_LINT, 'run', './...'], env);

    const dir = scratch({ files: GO_MODULE });
    expect(install(dir, ['--rigor', 'baseline', '--from', old], env).status).toBe(0);
    writeFileSync(join(dir, 'jump.go'), GOTO);
    commitAll(dir, 'install');
    expect(lint(dir).out).toContain('noGoto: OLD');

    const rerun = install(dir, fromRelease(), env);
    expect(rerun.status, rerun.out).toBe(0);
    const after = lint(dir);
    expect(after.out).toContain('noGoto: use a loop');
    expect(after.out).not.toContain('OLD');
  });

  // failOn: all. Without it gocritic logs the error and runs no rules. A warm
  // cache hides this too, so the run gets an empty one.
  it('fails the lint on a broken rules file instead of skipping it', () => {
    const dir = scratch({ files: GO_MODULE });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    const rules = join(dir, 'mission-adjacent/rules.go');
    writeFileSync(rules, read(dir, 'mission-adjacent/rules.go').replace('.Report(`', '.Report(1, `'));
    const cache = mkdtempSync(join(tmpdir(), 'ma-golangci-cache-'));
    const lint = sh(dir, 'go', ['run', '-mod=readonly', '-modfile=golangci-lint.mod', GOLANGCI_LINT, 'run', './...'], {
      ...goEnv(),
      GOLANGCI_LINT_CACHE: cache,
    });
    expect(lint.status, lint.out).not.toBe(0);
    expect(lint.out).toContain('ruleguard init error');
    expect(lint.out).toContain('exit status 3');
  });

  it('installs strict, and its own analyzer flags recursion', () => {
    const dir = scratch({ files: GO_MODULE });
    const run = install(dir, ['--rigor', 'strict', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(firstLine(dir, '.golangci.yml')).toBe(`# mission-adjacent ${TAG} strict`);
    expect(read(dir, '.golangci.yml')).toContain('- mnd');
    commitAll(dir, 'install');
    writeFileSync(join(dir, 'fact.go'), FACT);
    const lint = golangciLint(dir);
    expect(lint.status, lint.out).toBe(1);
    expect(lint.out).toContain('fact.go:7:13: fact calls itself.');
  });

  it('changes nothing on a rerun with the same tag and rigor, and keeps the pin', () => {
    const dir = scratch({ files: GO_MODULE });
    const pin = git(dir, 'rev-parse', 'HEAD').trim();
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    const again = install(dir, fromRelease());
    expect(again.status, again.out).toBe(0);
    expect(git(dir, 'status', '--porcelain')).toBe('');
    expect(read(dir, '.golangci.yml')).toContain(`new-from-rev: ${pin}`);
  });
});

/** Calls itself on line 7, column 13. */
const FACT =
  'package main\n\nfunc fact(n int) int {\n\tif n <= 1 {\n\t\treturn 1\n\t}\n\treturn n * fact(n-1)\n}\n\n' +
  'func init() { println(fact(3)) }\n';

/** A goto on line 7, column 3. */
const GOTO = 'package main\n\nfunc init() {\n\ti := 0\nagain:\n\tif i++; i < 3 {\n\t\tgoto again\n\t}\n}\n';

/** One unchecked error, which errcheck reports at baseline. */
const UNCHECKED = (path: string): string => `package main\n\nimport "os"\n\nfunc init() { os.Remove("${path}") }\n`;

function golangciLint(dir: string): Run {
  return sh(dir, 'go', ['run', '-mod=readonly', '-modfile=golangci-lint.mod', GOLANGCI_LINT, 'run', './...'], goEnv());
}

function checkFreeze(dir: string, base: string): Run {
  return sh(dir, 'bash', ['mission-adjacent/check-go-freeze.sh', '--base', base]);
}

describe('a Go module with problems', () => {
  /** Installed baseline over one existing problem, committed, with the pre-install commit returned. */
  function installed(): { dir: string; pin: string } {
    const dir = scratch({ files: { ...GO_MODULE, 'old.go': UNCHECKED('old') } });
    const pin = git(dir, 'rev-parse', 'HEAD').trim();
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    commitAll(dir, 'install');
    return { dir, pin };
  }

  it('freezes them at the install commit, and a new one still fails', () => {
    const { dir, pin } = installed();
    expect(read(dir, 'mission-adjacent/STAMP')).toBe(`mission-adjacent ${TAG} baseline go-from=${pin}\n`);
    expect(read(dir, '.golangci.yml')).toContain(`  new-from-rev: ${pin}\n`);
    const frozen = golangciLint(dir);
    expect(frozen.status, frozen.out).toBe(0);

    writeFileSync(join(dir, 'new.go'), UNCHECKED('new'));
    const fresh = golangciLint(dir);
    expect(fresh.status, fresh.out).toBe(1);
    expect(fresh.out).toContain('new.go');
    expect(fresh.out).not.toContain('old.go');
  });

  // A clone without the pinned commit can't diff against it, so golangci-lint reports everything.
  it('reports everything in a shallow clone, and the pin check says why', () => {
    const { dir } = installed();
    const shallow = mkdtempSync(join(tmpdir(), 'ma-shallow-'));
    git(shallow, 'clone', '-q', '--depth', '1', `file://${dir}`, '.');
    const lint = golangciLint(shallow);
    expect(lint.status, lint.out).toBe(1);
    expect(lint.out).toContain('old.go');
    const check = checkFreeze(shallow, 'HEAD');
    expect(check.status, check.out).toBe(1);
    expect(check.out).toMatch(/isn't in this clone/);
  });

  it('passes the pin check while the pin stays put', () => {
    const { dir, pin } = installed();
    git(dir, 'branch', 'base');
    writeFileSync(join(dir, 'main.go'), `${read(dir, 'main.go')}\n// touched\n`);
    commitAll(dir, 'work');
    const check = checkFreeze(dir, 'base');
    expect(check.status, check.out).toBe(0);
    // Before the install there was no pin, so the change that adds one passes.
    const adoption = checkFreeze(dir, pin);
    expect(adoption.status, adoption.out).toBe(0);
    expect(adoption.out).toMatch(/Review it by hand/);
  });

  it('fails the pin check when the pin moves', () => {
    const { dir, pin } = installed();
    git(dir, 'branch', 'base');
    const head = git(dir, 'rev-parse', 'HEAD').trim();
    writeFileSync(join(dir, '.golangci.yml'), read(dir, '.golangci.yml').replace(pin, head));
    commitAll(dir, 'move the pin');
    const check = checkFreeze(dir, 'base');
    expect(check.status, check.out).toBe(1);
    expect(check.out).toContain(`${pin} -> ${head}`);
  });

  it('fails the pin check when the pin is gone', () => {
    const { dir, pin } = installed();
    git(dir, 'branch', 'base');
    writeFileSync(join(dir, '.golangci.yml'), read(dir, '.golangci.yml').replace(`  new-from-rev: ${pin}\n`, ''));
    commitAll(dir, 'drop the pin');
    const check = checkFreeze(dir, 'base');
    expect(check.status, check.out).toBe(1);
    expect(check.out).toMatch(/removed/);
  });
});

/** math/rand/v2 twice: G404 flags Uint64N, and only the gaming rules flag the seeded ChaCha8. */
const WEAK_ROLL =
  'package main\n\nimport "math/rand/v2"\n\nfunc roll(seed [32]byte) uint64 {\n' +
  '\treturn rand.NewChaCha8(seed).Uint64() + rand.Uint64N(6)\n}\n\nfunc init() { println(roll([32]byte{})) }\n';

describe('a Go module with the gaming layer', () => {
  function installedWithGaming(): string {
    const dir = scratch({ files: GO_MODULE });
    const run = install(dir, ['--rigor', 'baseline', '--layer', 'gaming', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    commitAll(dir, 'install');
    return dir;
  }

  it('writes the gaming rules, and they flag a weak random roll', () => {
    const dir = installedWithGaming();
    expect(read(dir, 'mission-adjacent/rules-gaming.go')).toBe(
      `// mission-adjacent ${TAG} baseline layers=gaming\n${read(release, 'rules-gaming.go')}`,
    );
    expect(read(dir, '.golangci.yml')).toContain('        - G404\n');
    expect(read(dir, '.golangci.yml')).toContain('${config-path}/mission-adjacent/rules-gaming.go\n');
    writeFileSync(join(dir, 'roll.go'), WEAK_ROLL);
    const lint = golangciLint(dir);
    expect(lint.status, lint.out).toBe(1);
    expect(lint.out).toContain('G404: Use of weak random number generator');
    expect(lint.out).toContain('ruleguard: noWeakRandomV2:');
  });

  it('takes them out again with --layer none', () => {
    const dir = installedWithGaming();
    const rerun = install(dir, ['--layer', 'none', ...fromRelease()]);
    expect(rerun.status, rerun.out).toBe(0);
    expect(existsSync(join(dir, 'mission-adjacent/rules-gaming.go'))).toBe(false);
    expect(read(dir, '.golangci.yml')).not.toContain('G404');
    expect(read(dir, '.golangci.yml')).not.toContain('rules-gaming');
    writeFileSync(join(dir, 'roll.go'), WEAK_ROLL);
    const lint = golangciLint(dir);
    expect(lint.status, lint.out).toBe(0);
  });
});

describe('an install from v0.2.1 or earlier', () => {
  /** Puts an install back where those versions wrote it. */
  function moveToOldPlace(dir: string): void {
    mkdirSync(join(dir, 'vendor'), { recursive: true });
    git(dir, 'mv', 'mission-adjacent', 'vendor/mission-adjacent');
    for (const file of ['package.json', 'pnpm-workspace.yaml']) {
      if (existsSync(join(dir, file))) {
        writeFileSync(join(dir, file), read(dir, file).replaceAll('file:mission-adjacent/', 'file:vendor/mission-adjacent/'));
      }
    }
    commitAll(dir, 'old layout');
  }

  it('moves out of vendor/ on a rerun and keeps the rigor and layers', () => {
    const dir = scratch({ typescript: true, files: GO_MODULE });
    const pin = git(dir, 'rev-parse', 'HEAD').trim();
    expect(install(dir, ['--rigor', 'strict', '--layer', 'gaming', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    moveToOldPlace(dir);

    const run = install(dir, fromRelease());
    expect(run.status, run.out).toBe(0);
    expect(read(dir, 'mission-adjacent/STAMP')).toBe(`mission-adjacent ${TAG} strict layers=gaming go-from=${pin}\n`);
    expect(existsSync(join(dir, 'vendor'))).toBe(false);
    expect(read(dir, 'package.json')).not.toContain('vendor/');
    expect(read(dir, 'pnpm-workspace.yaml')).not.toContain('vendor/');
    const build = sh(dir, 'go', ['build', './...'], goEnv());
    expect(build.status, build.out).toBe(0);
  });

  it('leaves the rest of vendor/ alone', () => {
    const dir = scratch({ files: { 'vendor/other/keep.txt': 'mine\n' } });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    moveToOldPlace(dir);

    const run = install(dir, fromRelease());
    expect(run.status, run.out).toBe(0);
    expect(existsSync(join(dir, 'vendor/mission-adjacent'))).toBe(false);
    expect(read(dir, 'vendor/other/keep.txt')).toBe('mine\n');
  });
});

describe('an existing repo with violations', () => {
  it('freezes them, then a rerun changes nothing', () => {
    const dir = scratch({ typescript: true, wired: true, violations: true });
    const run = install(dir, ['--rigor', 'strict', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(read(dir, 'eslint-suppressions.json')).toContain('mission-adjacent/bounded-loops');
    expect(sh(dir, 'pnpm', ['exec', 'eslint', '.']).status).toBe(0);

    commitAll(dir, 'install');
    const again = install(dir, fromRelease());
    expect(again.status, again.out).toBe(0);
    expect(git(dir, 'status', '--porcelain')).toBe('');
  });

  it('prunes a suppression whose problem was fixed by hand', () => {
    const dir = scratch({ typescript: true, wired: true, violations: true });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    writeFileSync(join(dir, 'src/index.ts'), 'export const answer = 42;\n');
    commitAll(dir, 'fix the loop');

    const run = install(dir, fromRelease());
    expect(run.status, run.out).toBe(0);
    expect(read(dir, 'eslint-suppressions.json')).not.toContain('bounded-loops');
    expect(sh(dir, 'pnpm', ['exec', 'eslint', '.']).status).toBe(0);
  });

  it('says so when typecheck already fails, and freezes anyway', () => {
    const dir = scratch({ typescript: true, wired: true, violations: true, pkg: { scripts: { typecheck: 'exit 1' } } });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(run.out).toContain('typecheck already fails');
    expect(existsSync(join(dir, 'eslint-suppressions.json'))).toBe(true);
  });

  it('says how to wire it in when the ESLint config does not import it yet', () => {
    const dir = scratch({ typescript: true, violations: true });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(run.out).toContain('Next: import mission-adjacent.eslint.mjs');
    expect(existsSync(join(dir, 'eslint-suppressions.json'))).toBe(false);
  });
});

// A folder of ops scripts, the usual shape of a PowerShell repo.
const PS_CLEAN = 'function Get-Answer {\n    Write-Output -InputObject 42\n}\n';
const PS_INVOKE = 'function Invoke-Text {\n    param([string] $Text)\n    Invoke-Expression -Command $Text\n}\n';
const PS_WRITE_HOST = 'function Get-Greeting {\n    Write-Host -Object \'hi\'\n}\n';
const PS_SETTINGS = 'PSScriptAnalyzerSettings.psd1';
const PS_FROZEN = 'powershell-suppressions.json';
const PS_WRAPPER = 'mission-adjacent/psscriptanalyzer.ps1';
// Shared with psscriptanalyzer.e2e.ts, so the Gallery download happens once.
const PS_ENV = { ...process.env, MISSION_ADJACENT_CACHE: join(tmpdir(), 'ma-psscriptanalyzer-cache') };

function psLint(dir: string, ...args: string[]): Run {
  return sh(dir, 'pwsh', ['-NoProfile', '-NonInteractive', '-File', PS_WRAPPER, ...args], PS_ENV);
}

describe('a PowerShell repo', () => {
  it('installs baseline, freezes what is there, and the lint passes', () => {
    const dir = scratch({ files: { 'scripts/deploy.ps1': PS_INVOKE, 'scripts/tools.psm1': PS_CLEAN } });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()], PS_ENV);
    expect(run.status, run.out).toBe(0);

    expect(firstLine(dir, PS_SETTINGS)).toBe(`# mission-adjacent ${TAG} baseline`);
    expect(read(dir, PS_SETTINGS)).toBe(`# mission-adjacent ${TAG} baseline\n${read(release, 'baseline.PSScriptAnalyzerSettings.psd1')}`);
    expect(read(dir, PS_WRAPPER)).toBe(read(release, 'psscriptanalyzer.ps1'));
    expect(JSON.parse(read(dir, PS_FROZEN))).toEqual({ 'scripts/deploy.ps1': { PSAvoidUsingInvokeExpression: { count: 1 } } });
    expect(run.out).toContain(`pwsh -NoProfile -File ${PS_WRAPPER}`);
    expect(psLint(dir)).toEqual({ status: 0, out: '' });
  });

  it('fails the lint on a new problem after the install', () => {
    const dir = scratch({ files: { 'scripts/deploy.ps1': PS_CLEAN } });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()], PS_ENV).status).toBe(0);
    commitAll(dir, 'install');
    writeFileSync(join(dir, 'scripts/new.ps1'), PS_INVOKE);
    const lint = psLint(dir);
    expect(lint.status).toBe(1);
    expect(lint.out).toContain('scripts/new.ps1:3:5: PSAvoidUsingInvokeExpression');
  });

  it('changes nothing on a rerun with the same tag and rigor', () => {
    const dir = scratch({ files: { 'scripts/deploy.ps1': PS_INVOKE } });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()], PS_ENV).status).toBe(0);
    commitAll(dir, 'install');
    const run = install(dir, fromRelease(), PS_ENV);
    expect(run.status, run.out).toBe(0);
    expect(git(dir, 'status', '--porcelain')).toBe('');
  });

  it('prunes a fixed problem on a rerun', () => {
    const dir = scratch({ files: { 'scripts/deploy.ps1': PS_INVOKE } });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()], PS_ENV).status).toBe(0);
    writeFileSync(join(dir, 'scripts/deploy.ps1'), PS_CLEAN);
    commitAll(dir, 'install, then a fix');
    expect(install(dir, fromRelease(), PS_ENV).status).toBe(0);
    expect(read(dir, PS_FROZEN)).toBe('{}\n');
  });

  it('freezes what strict adds when a rerun moves to strict, and nothing else', () => {
    const dir = scratch({ files: { 'scripts/deploy.ps1': PS_INVOKE + PS_WRITE_HOST } });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()], PS_ENV).status).toBe(0);
    commitAll(dir, 'install');
    const run = install(dir, ['--rigor', 'strict', ...fromRelease()], PS_ENV);
    expect(run.status, run.out).toBe(0);
    expect(firstLine(dir, PS_SETTINGS)).toBe(`# mission-adjacent ${TAG} strict`);
    expect(JSON.parse(read(dir, PS_FROZEN))).toEqual({
      'scripts/deploy.ps1': { PSAvoidUsingInvokeExpression: { count: 1 }, PSAvoidUsingWriteHost: { count: 1 } },
    });
    expect(psLint(dir)).toEqual({ status: 0, out: '' });
  });

  it('refuses a rerun while a frozen rule has more problems than its count, and changes nothing', () => {
    const dir = scratch({ files: { 'scripts/deploy.ps1': PS_INVOKE } });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()], PS_ENV).status).toBe(0);
    writeFileSync(join(dir, 'scripts/more.ps1'), PS_INVOKE);
    commitAll(dir, 'install, then a new problem past a red build');
    const head = git(dir, 'rev-parse', 'HEAD');
    const run = install(dir, fromRelease(), PS_ENV);
    expect(run.status).not.toBe(0);
    expect(run.out).toContain('scripts/more.ps1 has 1 PSAvoidUsingInvokeExpression, frozen at 0');
    expectUntouched(dir, head);
  });

  it('installs nothing for PowerShell in a repo without any', () => {
    const dir = scratch({ typescript: true });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    for (const path of [PS_SETTINGS, PS_FROZEN, PS_WRAPPER]) {
      expect(existsSync(join(dir, path)), path).toBe(false);
    }
  });
});

describe('a failure changes nothing', () => {
  function fails(dir: string, args: string[], message: RegExp, env?: NodeJS.ProcessEnv): void {
    const head = git(dir, 'rev-parse', 'HEAD');
    const run = install(dir, args, env);
    expect(run.status).not.toBe(0);
    expect(run.out).toMatch(message);
    expectUntouched(dir, head);
  }

  it('when mission-adjacent/ is already there and not from the installer', () => {
    fails(
      scratch({ files: { 'mission-adjacent/notes.md': 'mine\n' } }),
      ['--rigor', 'baseline', ...fromRelease()],
      /mission-adjacent\/ is already there and has no STAMP/,
    );
  });

  it('on a first install without --rigor', () => {
    fails(scratch({ typescript: true }), fromRelease(), /first install needs --rigor/);
  });

  it('on an unknown --rigor', () => {
    fails(scratch({ typescript: true }), ['--rigor', 'paranoid', ...fromRelease()], /baseline or strict, not paranoid/);
  });

  it('on a dirty working tree', () => {
    const dir = scratch({ typescript: true });
    writeFileSync(join(dir, 'src/index.ts'), 'export const answer = 43;\n');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status).not.toBe(0);
    expect(run.out).toMatch(/working tree has changes/);
    expect(git(dir, 'status', '--porcelain')).toBe(' M src/index.ts\n');
  });

  it('when gh is not logged in', () => {
    const env = stubs({ gh: '[ "$1" = auth ] && exit 1\nexit 0' });
    fails(scratch({ typescript: true }), ['--rigor', 'baseline'], /gh isn't logged in/, env);
  });

  it('when the tag does not exist', () => {
    const env = stubs({ gh: '[ "$1" = auth ] && exit 0\necho "release not found" >&2\nexit 1' });
    fails(scratch({ typescript: true }), ['--rigor', 'baseline'], /couldn't download release .*release not found/, env);
  });

  it('on Go older than 1.26', () => {
    const env = stubs({ go: 'if [ "$1 $2" = "env GOVERSION" ]; then echo go1.25.3; else exit 1; fi' });
    fails(scratch({ files: GO_MODULE }), ['--rigor', 'baseline', ...fromRelease()], /Go 1\.25\.3 is too old/, env);
  });

  it('when the stamp pins the Go freeze to a commit that is not there', () => {
    const dir = scratch({ files: GO_MODULE });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    const stamp = read(dir, 'mission-adjacent/STAMP').replace(/go-from=\w+/, `go-from=${'f'.repeat(40)}`);
    writeFileSync(join(dir, 'mission-adjacent/STAMP'), stamp);
    commitAll(dir, 'install, then a rewrite');
    fails(dir, fromRelease(), /pins the Go freeze to f{40}, and that commit isn't in this repo/);
  });

  it('when the repo has its own golangci-lint config', () => {
    const files = { ...GO_MODULE, '.golangci.yaml': 'version: "2"\n' };
    fails(scratch({ files }), ['--rigor', 'baseline', ...fromRelease()], /\.golangci\.yaml is already there/);
  });

  it('on PowerShell older than 7.4.6', () => {
    const env = stubs({ pwsh: 'echo 7.4.5' });
    fails(scratch({ files: { 'scripts/deploy.ps1': PS_CLEAN } }), ['--rigor', 'baseline', ...fromRelease()], /PowerShell 7\.4\.5 is too old\. It needs 7\.4\.6 or later/, env);
  });

  it('when the repo has PowerShell and there is no pwsh', () => {
    const env = withoutPwsh();
    fails(scratch({ files: { 'scripts/deploy.ps1': PS_CLEAN } }), ['--rigor', 'baseline', ...fromRelease()], /found PowerShell files but no pwsh on PATH/, env);
  });

  it('when the repo has its own PSScriptAnalyzer settings', () => {
    const files = { 'scripts/deploy.ps1': PS_CLEAN, [PS_SETTINGS]: "@{ IncludeRules = @('PSAvoidUsingWriteHost') }\n" };
    fails(scratch({ files }), ['--rigor', 'baseline', ...fromRelease()], /PSScriptAnalyzerSettings\.psd1 is already there and isn't from this installer/);
  });

  it('when the PSScriptAnalyzer download is refused', () => {
    const env = { ...process.env, MISSION_ADJACENT_CACHE: mkdtempSync(join(tmpdir(), 'ma-ps-cache-')), PSSCRIPTANALYZER_URL: 'http://127.0.0.1:9/nothing.nupkg' };
    fails(scratch({ files: { 'scripts/deploy.ps1': PS_CLEAN } }), ['--rigor', 'baseline', ...fromRelease()], /couldn't download PSScriptAnalyzer/, env);
  });

  it('on pnpm 9', () => {
    const env = stubs({ pnpm: 'echo 9.15.9' });
    fails(scratch({ typescript: true }), ['--rigor', 'baseline', ...fromRelease()], /pnpm 9\.15\.9 is too old/, env);
  });

  it('on pnpm 10.4, which ignores overrides in pnpm-workspace.yaml', () => {
    const env = stubs({ pnpm: 'echo 10.4.1' });
    fails(scratch({ typescript: true }), ['--rigor', 'baseline', ...fromRelease()], /pnpm 10\.4\.1 is too old\. It needs 10\.5 or later/, env);
  });

  it('on an unknown --layer, naming the ones there are', () => {
    fails(scratch({ typescript: true }), ['--rigor', 'baseline', '--layer', 'poker', ...fromRelease()], /no layer poker\. It has: gaming/);
  });

  it('on a layer name that is not a plain word', () => {
    fails(scratch({ typescript: true }), ['--rigor', 'baseline', '--layer', '*', ...fromRelease()], /--layer takes a name like gaming, not '\*'/);
  });

  it('on a layer the release does not have', () => {
    const old = join(mkdtempSync(join(tmpdir(), 'ma-old-')), 'release');
    cpSync(release, old, { recursive: true });
    writeFileSync(join(old, 'release.txt'), read(old, 'release.txt').replace(/^layers=.*\n/m, ''));
    fails(scratch({ typescript: true }), ['--rigor', 'baseline', '--layer', 'gaming', '--from', old], /no layer gaming\. It has: none/);
  });

  it('when .gitignore hides a file it would write', () => {
    const dir = scratch({ typescript: true, files: { '.gitignore': 'node_modules/\n*.tgz\n' } });
    fails(
      dir,
      ['--rigor', 'baseline', ...fromRelease()],
      /mission-adjacent\/eslint-plugin-mission-adjacent-.*\.tgz is ignored by \.gitignore:2:\*\.tgz, .*Add !mission-adjacent\/\*\.tgz to \.gitignore/,
    );
  });

  it('when eslint --fix breaks typecheck', () => {
    // prefer-const rewrites the let. This typecheck stands in for tsc and fails once it's gone.
    const dir = scratch({
      typescript: true,
      wired: true,
      files: { 'src/index.ts': 'export function f(): number {\n  let mark = 1;\n  return mark;\n}\n' },
      pkg: { scripts: { typecheck: "grep -q 'let mark' src/index.ts" } },
    });
    fails(dir, ['--rigor', 'baseline', ...fromRelease()], /eslint --fix broke typecheck/);
  });

  it('on an npm repo', () => {
    const dir = scratch({ typescript: true, files: { 'package-lock.json': '{}\n' } });
    fails(dir, ['--rigor', 'baseline', ...fromRelease()], /found package-lock\.json/);
  });
});

// The rollback is a hard reset and a clean. These are the things a clean-tree
// check misses, which the reset or the clean would destroy.
describe('a failed install keeps what was there', () => {
  it('refuses untracked files that status.showUntrackedFiles=no hides', () => {
    const dir = scratch({ typescript: true });
    git(dir, 'config', 'status.showUntrackedFiles', 'no');
    writeFileSync(join(dir, 'notes.txt'), 'mine\n');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()], failingPnpmInstall());
    expect(run.status).not.toBe(0);
    expect(run.out).toMatch(/working tree has changes/);
    expect(read(dir, 'notes.txt')).toBe('mine\n');
  });

  it('refuses a file marked assume-unchanged, and says how to clear it', () => {
    const dir = scratch({ typescript: true });
    git(dir, 'update-index', '--assume-unchanged', 'src/index.ts');
    writeFileSync(join(dir, 'src/index.ts'), 'export const answer = 43;\n');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()], failingPnpmInstall());
    expect(run.status).not.toBe(0);
    expect(run.out).toMatch(/src\/index\.ts is marked assume-unchanged/);
    expect(run.out).toContain('git update-index --no-assume-unchanged');
    expect(read(dir, 'src/index.ts')).toBe('export const answer = 43;\n');
  });

  // An editor's background git can hold the index lock at the wrong moment.
  it('runs every rollback step past a git error, and prints the ones to finish by hand', () => {
    const dir = scratch({ typescript: true });
    const head = git(dir, 'rev-parse', 'HEAD');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()], failingPnpmInstall(': >.git/index.lock; '));
    expect(run.status).not.toBe(0);
    expect(existsSync(join(dir, 'mission-adjacent')), run.out).toBe(false);
    const steps = /Finish it by hand:\n((?: {2}.+\n)+)/.exec(run.out)?.[1];
    expect(steps, run.out).toBeDefined();
    expect(steps).toContain('git reset --hard HEAD');

    rmSync(join(dir, '.git/index.lock'));
    for (const step of steps!.trim().split('\n')) {
      expect(sh(dir, 'sh', ['-c', step.trim()]).status).toBe(0);
    }
    expectUntouched(dir, head);
  });
});

// ESLint doesn't read .gitignore. Anything it fixed or froze there would be
// out of the commit and out of reach of a rollback.
describe('files git ignores', () => {
  // prefer-const rewrites the let step, and bounded-loops would freeze the loop.
  const LOOSE = 'export function f(x: number): number {\n  let n = x;\n  let step = 1;\n  while (true) {\n    n += step;\n  }\n}\n';

  it('are left out of the autofix and the freeze, spaces and brackets in the path too', () => {
    const dir = scratch({ typescript: true, wired: true, violations: true, files: { '.gitignore': 'node_modules/\nlocal*/\n' } });
    const local = 'local [old] copy';
    mkdirSync(join(dir, local));
    writeFileSync(join(dir, local, 'tsconfig.json'), '{ "compilerOptions": { "strict": true, "module": "nodenext", "noEmit": true } }\n');
    writeFileSync(join(dir, local, 'try.ts'), LOOSE);
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(read(dir, `${local}/try.ts`)).toBe(LOOSE);
    expect(read(dir, 'eslint-suppressions.json')).toContain('src/index.ts');
    expect(read(dir, 'eslint-suppressions.json')).not.toContain('local');
  });

  it('include a git worktree kept in an ignored folder, with its own ESLint config', () => {
    const dir = scratch({ typescript: true, wired: true, files: { '.gitignore': 'node_modules/\n.worktrees/\n' } });
    git(dir, 'branch', 'feat');
    git(dir, 'worktree', 'add', '-q', '.worktrees/feat', 'feat');
    writeFileSync(join(dir, '.worktrees/feat/src/wip.ts'), LOOSE);
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(read(dir, '.worktrees/feat/src/wip.ts')).toBe(LOOSE);
  });
});

// A write through a symlink lands outside the repo, where a rollback can't reach.
describe('a symlink', () => {
  it.each(['.squawk.toml', 'package.json'])('at %s is refused before anything is written', (path) => {
    const dir = scratch({ typescript: true, files: { '.squawk.toml': 'mine\n' } });
    const outside = join(mkdtempSync(join(tmpdir(), 'ma-outside-')), path);
    const before = read(dir, path);
    writeFileSync(outside, before);
    rmSync(join(dir, path));
    symlinkSync(outside, join(dir, path));
    commitAll(dir, 'link');
    const head = git(dir, 'rev-parse', 'HEAD');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()], failingPnpmInstall());
    expect(run.status).not.toBe(0);
    expect(run.out).toContain(`${path} is a symlink`);
    expect(readFileSync(outside, 'utf8')).toBe(before);
    expectUntouched(dir, head);
  });

  it('in the source is left out of the autofix', () => {
    const loose = 'export function f(): number {\n  let mark = 1;\n  return mark;\n}\n';
    const dir = scratch({ typescript: true, wired: true });
    const outside = join(mkdtempSync(join(tmpdir(), 'ma-outside-')), 'shared.ts');
    writeFileSync(outside, loose);
    symlinkSync(outside, join(dir, 'src/shared.ts'));
    commitAll(dir, 'link');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(readFileSync(outside, 'utf8')).toBe(loose);
  });
});

describe('a Go workspace', () => {
  // go run refuses -modfile in workspace mode.
  it('installs, and the lint command runs, with a go.work at the root', () => {
    const dir = scratch({ files: { ...GO_MODULE, 'go.work': 'go 1.26\n\nuse (\n\t.\n\t./dep\n)\n' } });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    const command = `env GOWORK=off go run -mod=readonly -modfile=golangci-lint.mod ${GOLANGCI_LINT} run ./...`;
    expect(run.out).toContain(command);
    const lint = sh(dir, 'sh', ['-c', command], goEnv());
    expect(lint.status, lint.out).toBe(0);
  });

  // go mod vendor refuses workspace mode, and with GOWORK=off it would replace
  // the workspace's vendor/ with the module's.
  it('that vendors is refused before anything is written', () => {
    const dir = scratch({ files: { ...GO_MODULE, 'go.work': 'go 1.26\n\nuse (\n\t.\n\t./dep\n)\n' } });
    const vendor = sh(dir, 'go', ['work', 'vendor'], goEnv());
    expect(vendor.status, vendor.out).toBe(0);
    commitAll(dir, 'vendor');
    const head = git(dir, 'rev-parse', 'HEAD');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status).not.toBe(0);
    expect(run.out).toMatch(/can't vendor .* inside a Go workspace/);
    expectUntouched(dir, head);
  });

  // Nothing to vendor when go.mod already has the rules' requirement.
  it('that vendors and already requires the dsl installs', () => {
    const sums = read(release, 'golangci-lint.sum')
      .split('\n')
      .filter((line) => line.startsWith(`${DSL} ${DSL_VERSION} `) || line.startsWith(`${DSL} ${DSL_VERSION}/go.mod `));
    const dir = scratch({
      files: {
        ...GO_MODULE,
        'go.mod': `${GO_MODULE['go.mod']}\nrequire ${DSL} ${DSL_VERSION}\n`,
        'go.sum': `${sums.join('\n')}\n`,
        'go.work': 'go 1.26\n\nuse (\n\t.\n\t./dep\n)\n',
      },
    });
    const vendor = sh(dir, 'go', ['work', 'vendor'], goEnv());
    expect(vendor.status, vendor.out).toBe(0);
    commitAll(dir, 'vendor');
    const modules = read(dir, 'vendor/modules.txt');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(read(dir, 'vendor/modules.txt')).toBe(modules);
  });
});

describe('the edits to package.json and pnpm-workspace.yaml', () => {
  it('replace an override that sits after a comment at the start of a line', () => {
    const yaml = "overrides:\n  'is-number': '^7.0.0'\n# pinned by hand\n  typescript-eslint: 8.0.0\n";
    const dir = scratch({ typescript: true, files: { 'pnpm-workspace.yaml': yaml } });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    const after = read(dir, 'pnpm-workspace.yaml');
    expect(after.match(/^\s+'?typescript-eslint'?:/gm)).toHaveLength(1);
    expect(after).toContain("'is-number': '^7.0.0'");
    expect(after).toContain('# pinned by hand');
  });

  it('keep a byte order mark at the start of package.json', () => {
    const dir = scratch({ typescript: true });
    writeFileSync(join(dir, 'package.json'), `\uFEFF${read(dir, 'package.json')}`);
    commitAll(dir, 'bom');
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    const pkg = read(dir, 'package.json');
    expect(pkg.startsWith('\uFEFF{')).toBe(true);
    expect(pkg).toContain('"eslint-config-mission-adjacent": "file:mission-adjacent/');
  });
});

describe('build-release.sh', () => {
  /** A clone of this repo with the scripts as they are now, committed, and no tags. */
  function clone(): string {
    const dir = mkdtempSync(join(tmpdir(), 'ma-clone-'));
    git(dir, 'clone', '-q', '--no-tags', ROOT, '.');
    cpSync(join(ROOT, 'scripts'), join(dir, 'scripts'), { recursive: true });
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '--allow-empty', '-m', 'scripts');
    return dir;
  }

  function build(dir: string): Run {
    return sh(dir, 'bash', ['scripts/build-release.sh', TAG, join(mkdtempSync(join(tmpdir(), 'ma-out-')), 'release')]);
  }

  it('refuses a tag that is not on HEAD', () => {
    const dir = clone();
    git(dir, 'tag', '-a', '-m', TAG, TAG);
    git(dir, 'commit', '-q', '--allow-empty', '-m', 'after the tag');
    const run = build(dir);
    expect(run.status).not.toBe(0);
    expect(run.out).toContain(`HEAD isn't ${TAG}`);
  });

  it('refuses a tree with changes, untracked files included', () => {
    const dir = clone();
    git(dir, 'tag', '-a', '-m', TAG, TAG);
    writeFileSync(join(dir, 'stray.txt'), 'x\n');
    const run = build(dir);
    expect(run.status).not.toBe(0);
    expect(run.out).toMatch(/working tree has changes/);
  });

  // How a release is made: git tag -s on a clean main, then this.
  it('builds right after the tag on a clean tree', () => {
    const dir = clone();
    const deps = sh(dir, 'pnpm', ['install', '--frozen-lockfile', '--offline']);
    expect(deps.status, deps.out).toBe(0);
    git(dir, 'tag', '-a', '-m', TAG, TAG);
    const run = build(dir);
    expect(run.status, run.out).toBe(0);
    expect(run.out).toContain(`Built ${TAG}`);
  });
});
