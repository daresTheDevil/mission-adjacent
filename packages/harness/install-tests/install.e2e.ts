/**
 * install.sh against scratch repos, from a release folder built the way a real
 * release is. Misses the real `gh release download`: the gh here is a stub that
 * only fails, to prove those failures leave the repo alone.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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
  execFileSync(join(ROOT, 'scripts/build-release.sh'), [TAG, release], { stdio: 'pipe' });
});

interface Run {
  readonly status: number;
  readonly out: string;
}

function sh(dir: string, command: string, args: string[], env: NodeJS.ProcessEnv = process.env): Run {
  const run = spawnSync(command, args, { cwd: dir, env, encoding: 'utf8' });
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

describe('a new repo', () => {
  it('installs baseline', () => {
    const dir = scratch({ typescript: true });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);

    const stamp = `mission-adjacent ${TAG} baseline`;
    expect(read(dir, 'vendor/mission-adjacent/STAMP')).toBe(`${stamp}\n`);
    expect(firstLine(dir, '.squawk.toml')).toBe(`# ${stamp}`);
    expect(read(dir, '.squawk.toml')).not.toContain('included_rules');
    expect(firstLine(dir, 'mission-adjacent.eslint.mjs')).toBe(`// ${stamp}`);
    expect(read(dir, 'mission-adjacent.eslint.mjs')).not.toContain('loud');
    expect(read(dir, 'mission-adjacent.eslint.mjs')).not.toContain('gaming');

    const pkg = JSON.parse(read(dir, 'package.json')) as { devDependencies: Record<string, string> };
    expect(pkg.devDependencies['eslint-config-mission-adjacent']).toMatch(/^file:vendor\/mission-adjacent\//);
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
    const dir = scratch({ typescript: true, files: { '.gitignore': 'node_modules/\n*.tgz\n!vendor/mission-adjacent/*.tgz\n' } });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);
    expect(sh(dir, 'git', ['status', '--porcelain', '--untracked-files=all']).out).toMatch(
      /vendor\/mission-adjacent\/eslint-plugin-mission-adjacent-.*\.tgz/,
    );
  });
});

describe('a pnpm 10 repo with overrides in package.json', () => {
  // pnpm 10 skips pnpm-workspace.yaml's overrides when package.json has its own.
  it('adds ours next to them', () => {
    const dir = scratch({
      typescript: true,
      pkg: { packageManager: 'pnpm@10.15.1', pnpm: { overrides: { 'is-number': '^7.0.0' } } },
    });
    const run = install(dir, ['--rigor', 'baseline', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);

    const pkg = JSON.parse(read(dir, 'package.json')) as { pnpm: { overrides: Record<string, string> } };
    expect(pkg.pnpm.overrides['is-number']).toBe('^7.0.0');
    expect(pkg.pnpm.overrides['eslint-plugin-mission-adjacent']).toMatch(/^file:vendor\/mission-adjacent\//);
    expect(existsSync(join(dir, 'pnpm-workspace.yaml'))).toBe(false);
  });
});

describe('a layer', () => {
  it('installs gaming at baseline', () => {
    const dir = scratch({ typescript: true });
    const run = install(dir, ['--rigor', 'baseline', '--layer', 'gaming', ...fromRelease()]);
    expect(run.status, run.out).toBe(0);

    const stamp = `mission-adjacent ${TAG} baseline layers=gaming`;
    expect(read(dir, 'vendor/mission-adjacent/STAMP')).toBe(`${stamp}\n`);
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
    expect(read(dir, 'vendor/mission-adjacent/STAMP')).toBe(`mission-adjacent ${TAG} strict layers=gaming\n`);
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
    expect(read(dir, 'vendor/mission-adjacent/STAMP')).toBe(`mission-adjacent ${TAG} baseline\n`);
    expect(read(dir, 'mission-adjacent.eslint.mjs')).not.toContain('gaming');
  });
});

describe('a rerun', () => {
  it('keeps a rigor set by hand in the stamp', () => {
    const dir = scratch({ typescript: true });
    expect(install(dir, ['--rigor', 'baseline', ...fromRelease()]).status).toBe(0);
    commitAll(dir, 'install');
    writeFileSync(join(dir, 'vendor/mission-adjacent/STAMP'), `mission-adjacent ${TAG} strict\n`);
    commitAll(dir, 'go strict');

    const run = install(dir, fromRelease());
    expect(run.status, run.out).toBe(0);
    expect(read(dir, 'mission-adjacent.eslint.mjs')).toContain('...loud,');
    expect(read(dir, '.squawk.toml')).toContain('included_rules');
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

describe('a failure changes nothing', () => {
  function fails(dir: string, args: string[], message: RegExp, env?: NodeJS.ProcessEnv): void {
    const head = git(dir, 'rev-parse', 'HEAD');
    const run = install(dir, args, env);
    expect(run.status).not.toBe(0);
    expect(run.out).toMatch(message);
    expectUntouched(dir, head);
  }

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

  it('on pnpm 9', () => {
    const env = stubs({ pnpm: 'echo 9.15.9' });
    fails(scratch({ typescript: true }), ['--rigor', 'baseline', ...fromRelease()], /pnpm 9\.15\.9 is too old/, env);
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
      /vendor\/mission-adjacent\/eslint-plugin-mission-adjacent-.*\.tgz is ignored by \.gitignore:2:\*\.tgz, .*Add !vendor\/mission-adjacent\/\*\.tgz to \.gitignore/,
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
