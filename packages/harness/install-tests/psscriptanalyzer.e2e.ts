/**
 * scripts/psscriptanalyzer.ps1 against scratch repos: the freeze, the prune,
 * the base check, and a download that goes wrong. Needs pwsh 7.4.6 or later,
 * and the network for the first download into a shared cache under tmpdir.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const WRAPPER = join(ROOT, 'scripts/psscriptanalyzer.ps1');
const SETTINGS = 'PSScriptAnalyzerSettings.psd1';
const SUPPRESSIONS = 'powershell-suppressions.json';
// Shared by every run here, so the Gallery download happens once.
const CACHE = join(tmpdir(), 'ma-psscriptanalyzer-cache');

interface Run {
  readonly status: number;
  readonly out: string;
}

// Async, because the download tests serve the package from this process.
function wrapper(dir: string, args: string[], env: NodeJS.ProcessEnv = {}): Promise<Run> {
  return new Promise((resolve, reject) => {
    const child = spawn('pwsh', ['-NoProfile', '-NonInteractive', '-File', WRAPPER, ...args], {
      cwd: dir,
      env: { ...process.env, MISSION_ADJACENT_CACHE: CACHE, ...env },
    });
    let out = '';
    child.stdout.on('data', (chunk: Buffer) => (out += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (out += chunk.toString()));
    child.on('error', reject);
    child.on('close', (status) => resolve({ status: status ?? -1, out }));
  });
}

function git(dir: string, ...args: string[]): string {
  return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    cwd: dir,
    encoding: 'utf8',
  });
}

function write(dir: string, files: Readonly<Record<string, string>>): void {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
}

function commitAll(dir: string, message: string): void {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', message);
}

function settings(rigor: 'baseline' | 'strict'): string {
  return readFileSync(join(ROOT, `configs/powershell/${rigor}.psd1`), 'utf8');
}

function read(dir: string, path: string): string {
  return readFileSync(join(dir, path), 'utf8');
}

const INVOKE = (name: string): string => `function Invoke-${name} {\n    param([string] $Text)\n    Invoke-Expression -Command $Text\n}\n`;
const WRITE_HOST = 'function Get-Greeting {\n    Write-Host -Object \'hi\'\n}\n';
const CLEAN = 'function Get-Answer {\n    Write-Output -InputObject 42\n}\n';
// PSScriptAnalyzer reports a parse error under the parser's ID, which no settings file lists.
const BROKEN = 'function Get-Answer {\n    Write-Output -InputObject 42\n';

function repo(rigor: 'baseline' | 'strict', files: Readonly<Record<string, string>>): string {
  const dir = mkdtempSync(join(tmpdir(), 'ma-ps-'));
  git(dir, 'init', '-q');
  write(dir, { [SETTINGS]: settings(rigor), ...files });
  commitAll(dir, 'init');
  return dir;
}

beforeAll(async () => {
  // Warm the cache, so a slow Gallery fails here and not in the first test.
  const dir = repo('baseline', { 'a.ps1': CLEAN });
  const run = await wrapper(dir, ['-All']);
  expect(run).toEqual({ status: 0, out: '' });
});

describe('the freeze', () => {
  it('counts every problem per file and rule, then passes', async () => {
    const dir = repo('baseline', { 'a.ps1': INVOKE('One') + INVOKE('Two'), 'b.ps1': INVOKE('Three') });
    expect((await wrapper(dir, ['-Freeze'])).status).toBe(0);
    expect(JSON.parse(read(dir, SUPPRESSIONS))).toEqual({
      'a.ps1': { PSAvoidUsingInvokeExpression: { count: 2 } },
      'b.ps1': { PSAvoidUsingInvokeExpression: { count: 1 } },
    });
    expect(await wrapper(dir, [])).toEqual({ status: 0, out: '' });
  });

  it('refuses to overwrite a suppressions file', async () => {
    const dir = repo('baseline', { 'a.ps1': INVOKE('One'), [SUPPRESSIONS]: '{}\n' });
    const run = await wrapper(dir, ['-Freeze']);
    expect(run.status).toBe(2);
    expect(run.out).toContain('already there');
    expect(read(dir, SUPPRESSIONS)).toBe('{}\n');
  });

  it('fails on one more problem, and lists every one of that rule in that file', async () => {
    const dir = repo('baseline', { 'a.ps1': INVOKE('One') });
    await wrapper(dir, ['-Freeze']);
    write(dir, { 'a.ps1': INVOKE('One') + INVOKE('Two') });
    const run = await wrapper(dir, []);
    expect(run.status).toBe(1);
    expect(run.out).toContain('a.ps1:3:5: PSAvoidUsingInvokeExpression');
    expect(run.out).toContain('a.ps1:7:5: PSAvoidUsingInvokeExpression');
    expect(run.out).toContain('a.ps1 has 2 PSAvoidUsingInvokeExpression, frozen at 1');
  });

  it('fails on a problem in a new file', async () => {
    const dir = repo('baseline', { 'a.ps1': CLEAN });
    await wrapper(dir, ['-Freeze']);
    write(dir, { 'scripts/b.psm1': INVOKE('One') });
    const run = await wrapper(dir, []);
    expect(run.status).toBe(1);
    expect(run.out).toContain('scripts/b.psm1:3:5: PSAvoidUsingInvokeExpression');
  });

  it('lints a file whose name has wildcard characters in it', async () => {
    const dir = repo('baseline', { 'deploy[1].ps1': INVOKE('One') });
    const run = await wrapper(dir, ['-All']);
    expect(run.status).toBe(1);
    expect(run.out).toContain('deploy[1].ps1:3:5: PSAvoidUsingInvokeExpression');
  });

  it('skips what git ignores', async () => {
    const dir = repo('baseline', { 'a.ps1': CLEAN, '.gitignore': 'out/\n' });
    await wrapper(dir, ['-Freeze']);
    write(dir, { 'out/b.ps1': INVOKE('One') });
    expect(await wrapper(dir, [])).toEqual({ status: 0, out: '' });
  });

  it('fails when a frozen problem is gone, until the count is pruned', async () => {
    const dir = repo('baseline', { 'a.ps1': INVOKE('One') + INVOKE('Two') });
    await wrapper(dir, ['-Freeze']);
    write(dir, { 'a.ps1': INVOKE('One') });
    const stale = await wrapper(dir, []);
    expect(stale.status).toBe(1);
    expect(stale.out).toContain('a.ps1 has 1 PSAvoidUsingInvokeExpression, frozen at 2. Run with -Prune');
    expect((await wrapper(dir, ['-Prune'])).status).toBe(0);
    expect(JSON.parse(read(dir, SUPPRESSIONS))).toEqual({ 'a.ps1': { PSAvoidUsingInvokeExpression: { count: 1 } } });
    expect(await wrapper(dir, [])).toEqual({ status: 0, out: '' });
  });

  it('drops a file from the counts once it is clean', async () => {
    const dir = repo('baseline', { 'a.ps1': INVOKE('One') });
    await wrapper(dir, ['-Freeze']);
    write(dir, { 'a.ps1': CLEAN });
    await wrapper(dir, ['-Prune']);
    expect(read(dir, SUPPRESSIONS)).toBe('{}\n');
  });

  it('will not prune a count up', async () => {
    const dir = repo('baseline', { 'a.ps1': INVOKE('One') });
    await wrapper(dir, ['-Freeze']);
    const before = read(dir, SUPPRESSIONS);
    write(dir, { 'a.ps1': INVOKE('One') + INVOKE('Two') });
    const run = await wrapper(dir, ['-Prune']);
    expect(run.status).toBe(2);
    expect(run.out).toContain('a.ps1 has 2 PSAvoidUsingInvokeExpression, frozen at 1');
    expect(read(dir, SUPPRESSIONS)).toBe(before);
  });

  it('freezes what a rule new since -Previous finds, and still refuses growth in the old ones', async () => {
    const dir = repo('baseline', { 'a.ps1': INVOKE('One') + WRITE_HOST });
    await wrapper(dir, ['-Freeze']);
    write(dir, { 'old.psd1': settings('baseline'), [SETTINGS]: settings('strict') });
    expect((await wrapper(dir, ['-Prune', '-Previous', 'old.psd1'])).status).toBe(0);
    expect(JSON.parse(read(dir, SUPPRESSIONS))).toEqual({
      'a.ps1': { PSAvoidUsingInvokeExpression: { count: 1 }, PSAvoidUsingWriteHost: { count: 1 } },
    });
    write(dir, { 'a.ps1': INVOKE('One') + INVOKE('Two') + WRITE_HOST });
    expect((await wrapper(dir, ['-Prune', '-Previous', 'old.psd1'])).status).toBe(2);
  });

  it('refuses to prune in a parse error, which no settings file runs', async () => {
    const dir = repo('baseline', { 'a.ps1': CLEAN });
    await wrapper(dir, ['-Freeze']);
    write(dir, { 'b.ps1': BROKEN });
    const run = await wrapper(dir, ['-Prune']);
    expect(run.status).toBe(2);
    expect(run.out).toContain('b.ps1 has 1 MissingEndCurlyBrace, frozen at 0');
  });

  it('refuses a suppressions file with a count that is not a positive whole number', async () => {
    const dir = repo('baseline', { 'a.ps1': CLEAN, [SUPPRESSIONS]: '{ "a.ps1": { "PSAvoidUsingInvokeExpression": { "count": "1" } } }\n' });
    const run = await wrapper(dir, []);
    expect(run.status).toBe(2);
    expect(run.out).toContain('has no usable count');
  });

  it('refuses to run anywhere but the repo root', async () => {
    const dir = repo('baseline', { 'sub/a.ps1': CLEAN });
    const run = await wrapper(join(dir, 'sub'), ['-All']);
    expect(run.status).toBe(2);
    expect(run.out).toContain('run this from the repo root');
  });
});

describe('the base check', () => {
  async function frozenOnMain(files: Readonly<Record<string, string>>): Promise<string> {
    const dir = repo('baseline', files);
    await wrapper(dir, ['-Freeze']);
    commitAll(dir, 'freeze');
    git(dir, 'branch', 'base');
    return dir;
  }

  it('passes while no count grows', async () => {
    const dir = await frozenOnMain({ 'a.ps1': INVOKE('One') });
    const run = await wrapper(dir, ['-Base', 'base']);
    expect(run).toEqual({ status: 0, out: `${SUPPRESSIONS} grew nowhere since base.\n` });
  });

  it('fails when a count grew', async () => {
    const dir = await frozenOnMain({ 'a.ps1': INVOKE('One') });
    write(dir, { [SUPPRESSIONS]: '{ "a.ps1": { "PSAvoidUsingInvokeExpression": { "count": 2 } } }\n' });
    const run = await wrapper(dir, ['-Base', 'base']);
    expect(run.status).toBe(1);
    expect(run.out).toContain('a.ps1 PSAvoidUsingInvokeExpression went from 1 to 2');
  });

  it("lets through counts for a rule the base's settings didn't run", async () => {
    const dir = await frozenOnMain({ 'a.ps1': INVOKE('One') + WRITE_HOST });
    write(dir, { 'old.psd1': settings('baseline'), [SETTINGS]: settings('strict') });
    await wrapper(dir, ['-Prune', '-Previous', 'old.psd1']);
    rmSync(join(dir, 'old.psd1'));
    commitAll(dir, 'go strict');
    expect((await wrapper(dir, ['-Base', 'base'])).status).toBe(0);
  });

  it('fails when a parse error count grew, since no settings file lists one', async () => {
    const dir = await frozenOnMain({ 'a.ps1': INVOKE('One') });
    write(dir, {
      [SUPPRESSIONS]: '{ "a.ps1": { "PSAvoidUsingInvokeExpression": { "count": 1 } }, "b.ps1": { "MissingEndCurlyBrace": { "count": 1 } } }\n',
    });
    const run = await wrapper(dir, ['-Base', 'base']);
    expect(run.status).toBe(1);
    expect(run.out).toContain('b.ps1 MissingEndCurlyBrace went from 0 to 1');
  });

  it('follows a renamed file', async () => {
    const dir = await frozenOnMain({ 'a.ps1': INVOKE('One') });
    renameSync(join(dir, 'a.ps1'), join(dir, 'b.ps1'));
    write(dir, { [SUPPRESSIONS]: '{ "b.ps1": { "PSAvoidUsingInvokeExpression": { "count": 1 } } }\n' });
    commitAll(dir, 'rename');
    expect((await wrapper(dir, ['-Base', 'base'])).status).toBe(0);
  });

  it('says to review by hand when the base has no suppressions file', async () => {
    const dir = repo('baseline', { 'a.ps1': INVOKE('One') });
    git(dir, 'branch', 'base');
    await wrapper(dir, ['-Freeze']);
    commitAll(dir, 'freeze');
    expect(await wrapper(dir, ['-Base', 'base'])).toEqual({
      status: 0,
      out: `${SUPPRESSIONS} is new on this branch. Review it by hand.\n`,
    });
  });

  it('fails loudly on a ref that is not there', async () => {
    const dir = await frozenOnMain({ 'a.ps1': CLEAN });
    const run = await wrapper(dir, ['-Base', 'origin/nope']);
    expect(run.status).toBe(2);
    expect(run.out).toContain("origin/nope isn't a commit here");
  });
});

describe('the download', () => {
  let server: Server;
  let url = '';

  beforeAll(async () => {
    server = createServer((request, response) => {
      if (request.url === '/junk.nupkg') {
        response.writeHead(200, { 'content-type': 'application/octet-stream' });
        response.end('not the package');
        return;
      }
      response.writeHead(404);
      response.end();
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  });

  afterAll(() => {
    server.close();
  });

  // An empty cache each time, so the wrapper has to download.
  const emptyCache = (): string => mkdtempSync(join(tmpdir(), 'ma-ps-cache-'));

  it('refuses a package whose sha256 is wrong, and keeps nothing', async () => {
    const dir = repo('baseline', { 'a.ps1': CLEAN });
    const cache = emptyCache();
    const run = await wrapper(dir, ['-All'], { MISSION_ADJACENT_CACHE: cache, PSSCRIPTANALYZER_URL: `${url}/junk.nupkg` });
    expect(run.status).toBe(2);
    expect(run.out).toContain('Refusing to run it');
    expect(execFileSync('find', [cache, '-type', 'f'], { encoding: 'utf8' })).toBe('');
  });

  it('fails loudly when the download does', async () => {
    const dir = repo('baseline', { 'a.ps1': CLEAN });
    const run = await wrapper(dir, ['-All'], { MISSION_ADJACENT_CACHE: emptyCache(), PSSCRIPTANALYZER_URL: `${url}/missing.nupkg` });
    expect(run.status).toBe(2);
    expect(run.out).toContain("couldn't download PSScriptAnalyzer 1.25.0");
  });
});
