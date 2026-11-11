/**
 * check-rule-docs
 *
 * Lints every snippet under `### Fails` and `### Passes` in the plugin's rule
 * pages with the shipped config plus the gaming layer, with type information.
 * Only the page's own rule counts. A Fails snippet has to fire the page's rule, a Passes snippet has to
 * leave it quiet, and neither can fail to parse. Exits 1 otherwise, so a page
 * can't show something the rule doesn't do.
 */
import { mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import config, { gaming } from 'eslint-config-mission-adjacent';

import { docExamples } from './rule-docs.js';

const DOCS = fileURLToPath(new URL('../../../packages/eslint-plugin-mission-adjacent/docs/rules/', import.meta.url));

const TSCONFIG = {
  compilerOptions: { strict: true, target: 'esnext', module: 'esnext', moduleResolution: 'bundler', lib: ['esnext'], types: [], noEmit: true },
  include: ['*.ts'],
};

interface Snippet {
  readonly file: string;
  readonly kind: 'fails' | 'passes';
}

interface Result {
  readonly rule: string;
  readonly file: string;
  readonly kind: Snippet['kind'];
  readonly fired: number;
  readonly fatal: string | undefined;
}

function writeSnippets(dir: string, rule: string, markdown: string): Snippet[] {
  const { setup, fails, passes } = docExamples(markdown);
  const write = (kind: Snippet['kind'], code: string, index: number): Snippet => {
    const file = `${rule}-${kind}-${String(index + 1)}.ts`;
    writeFileSync(join(dir, file), `${setup}${code}\nexport {};\n`);
    return { file, kind };
  };
  return [...fails.map((code, i) => write('fails', code, i)), ...passes.map((code, i) => write('passes', code, i))];
}

async function checkPage(page: string): Promise<Result[]> {
  const rule = basename(page, '.md');
  const id = `mission-adjacent/${rule}`;
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ma-rule-docs-')));
  try {
    const snippets = writeSnippets(dir, rule, readFileSync(page, 'utf8'));
    if (snippets.length === 0) {
      return [];
    }
    writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify(TSCONFIG));
    const eslint = new ESLint({
      cwd: dir,
      overrideConfigFile: true,
      overrideConfig: [
        ...config,
        ...gaming,
        { files: ['**/*.ts'], languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: dir } } },
      ],
    });
    const results = await eslint.lintFiles(snippets.map((s) => s.file));
    return snippets.map((snippet) => {
      const messages = results.find((r) => basename(r.filePath) === snippet.file)?.messages ?? [];
      return {
        rule,
        file: snippet.file,
        kind: snippet.kind,
        fired: messages.filter((m) => m.ruleId === id).length,
        fatal: messages.find((m) => m.fatal === true)?.message,
      };
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function passed(result: Result): boolean {
  if (result.fatal !== undefined) {
    return false;
  }
  return result.kind === 'fails' ? result.fired > 0 : result.fired === 0;
}

async function main(): Promise<number> {
  const pages = readdirSync(DOCS).filter((name) => name.endsWith('.md')).sort();
  const results = (await Promise.all(pages.map((name) => checkPage(join(DOCS, name))))).flat();
  for (const result of results) {
    const why = result.fatal === undefined ? `fired ${String(result.fired)}` : `doesn't parse: ${result.fatal}`;
    console.log(`${passed(result) ? 'PASS' : 'FAIL'}  ${result.file}  ${why}`);
  }
  const failures = results.filter((result) => !passed(result));
  if (failures.length > 0) {
    console.error(`\n${String(failures.length)} snippet(s) in the rule docs don't do what the page says.`);
    return 1;
  }
  console.log(`\nAll ${String(results.length)} snippets in ${String(pages.length)} rule pages do what they say.`);
  return 0;
}

process.exitCode = await main();
