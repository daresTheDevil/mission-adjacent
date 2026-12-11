/**
 * Renders docs/examples/{go,postgres,powershell}.md from the samples, with what the
 * pinned tool reports on each bad one.
 *
 *   tsx src/gen-examples.ts           write the pages
 *   tsx src/gen-examples.ts --check   fail if a page is stale
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Rigor, Table } from './applicability.js';
import { citation, renderPage } from './examples.js';
import type { Example, Finding, Page } from './examples.js';
import { GAMING_SAMPLES_DIR, allSamples, configText as goConfigText, hits, lintSamples, targetOf } from './golangci.js';
import type { Issue } from './golangci.js';
import { readSamples } from './samples.js';
import type { Sample } from './samples.js';
import { SAMPLES_DIR as SQL_SAMPLES, configFor as sqlConfigFor, violations } from './squawk.js';
import { lintSamples as psLintSamples, readPowerShellSamples, ruleOf } from './psscriptanalyzer.js';
import type { Finding as PsFinding } from './psscriptanalyzer.js';

const docs = fileURLToPath(new URL('../../../docs/', import.meta.url));

function goodFor(samples: readonly Sample[], rule: string): string | undefined {
  return samples.find((sample) => sample.rule === rule && sample.kind === 'good')?.code;
}

function goPage(table: Table): Page {
  const samples = allSamples();
  const gaming = new Set(readSamples(GAMING_SAMPLES_DIR, '.go').map((sample) => sample.rule));
  const baseline = lintSamples(samples, goConfigText('baseline'));
  const strict = lintSamples(samples, goConfigText('strict'));
  const strictGaming = lintSamples(samples, goConfigText('strict', ['gaming']));
  const matching = (issues: Map<string, Issue[]>, sample: Sample): Issue[] =>
    (issues.get(sample.path) ?? []).filter((issue) => hits(targetOf(sample.rule), issue));
  const examples = samples
    .filter((sample) => sample.kind === 'bad')
    .map((sample): Example => {
      const layer = gaming.has(sample.rule);
      const rigor: Rigor = matching(baseline, sample).length > 0 ? 'baseline' : 'strict';
      const findings: Finding[] = matching(layer ? strictGaming : strict, sample).map((issue) => ({
        line: issue.line,
        message: `${issue.text} (${issue.linter})`,
      }));
      return {
        rule: sample.rule,
        rigor: layer ? 'gaming' : rigor,
        file: basename(sample.path),
        bad: sample.code,
        findings,
        good: goodFor(samples, sample.rule),
        why: citation(table, 'golangci-lint', sample.rule),
      };
    });
  return {
    title: 'Go examples',
    source: 'samples/go/ and samples/go-gaming/',
    intro:
      'What each check in the Go configs flags. A folder named `gosec-G115` is gosec rule G115, `govet` alone is govet\'s default analyzers, and `ruleguard-noGoto` is the `noGoto` rule in `configs/go/rules.go`. The gaming layer\'s rules come last. CI runs golangci-lint on every sample here: each bad one has to fire under the rigor or layer it says, and each good one has to stay quiet under every config. The message is golangci-lint\'s own.',
    tool: 'golangci-lint',
    lang: 'go',
    examples,
  };
}

function postgresPage(table: Table): Page {
  const samples = readSamples(SQL_SAMPLES, '.sql');
  const examples = samples
    .filter((sample) => sample.kind === 'bad')
    .map((sample): Example => {
      const file = `${SQL_SAMPLES}/${sample.path}`;
      const own = (rigor: Rigor) => violations(sqlConfigFor(rigor), file).filter((v) => v.rule === sample.rule);
      const findings: Finding[] = own('strict').map((v) => ({
        line: v.line,
        message: v.help === null ? v.message : `${v.message} ${v.help}`,
      }));
      return {
        rule: sample.rule,
        rigor: own('baseline').length > 0 ? 'baseline' : 'strict',
        file: basename(sample.path),
        bad: sample.code,
        findings,
        good: goodFor(samples, sample.rule),
        why: citation(table, 'squawk', sample.rule),
      };
    });
  return {
    title: 'Postgres examples',
    source: 'samples/postgres/',
    intro:
      'What each squawk rule in the Postgres configs flags. CI runs squawk on every sample here: each bad one has to fire under the rigor it says, and each good one has to stay quiet. Only the rule\'s own message is shown. Most samples also trip `require-lock-timeout` and `require-statement-timeout`, which have samples of their own.',
    tool: 'squawk',
    lang: 'sql',
    examples,
  };
}

function powershellPage(table: Table): Page {
  const samples = readPowerShellSamples();
  const baseline = psLintSamples('baseline');
  const strict = psLintSamples('strict');
  const matching = (findings: Map<string, PsFinding[]>, sample: Sample): PsFinding[] =>
    (findings.get(sample.path) ?? []).filter((finding) => finding.rule === ruleOf(sample.rule));
  const examples = samples
    .filter((sample) => sample.kind === 'bad')
    .map((sample): Example => ({
      rule: sample.rule,
      rigor: matching(baseline, sample).length > 0 ? 'baseline' : 'strict',
      file: basename(sample.path),
      bad: sample.code,
      findings: matching(strict, sample).map((finding) => ({ line: finding.line, message: finding.message })),
      good: goodFor(samples, sample.rule),
      why: citation(table, 'psscriptanalyzer', sample.rule),
    }));
  return {
    title: 'PowerShell examples',
    source: 'samples/powershell/',
    intro:
      "What each PSScriptAnalyzer rule in the PowerShell settings flags. A folder is the rule's name without PSScriptAnalyzer's `PS` prefix. Two rules only look at modules, so their samples are `.psm1`. CI runs the pinned PSScriptAnalyzer on every sample here through the same wrapper a repo gets: each bad one has to fire under the rigor it says, and each good one has to stay quiet under both. The message is PSScriptAnalyzer's own.",
    tool: 'psscriptanalyzer',
    lang: 'powershell',
    examples,
  };
}

function main(): number {
  const table = JSON.parse(readFileSync(`${docs}applicability.json`, 'utf8')) as Table;
  const pages: [string, Page][] = [
    ['examples/go.md', goPage(table)],
    ['examples/postgres.md', postgresPage(table)],
    ['examples/powershell.md', powershellPage(table)],
  ];
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const [path, page] of pages) {
    const markdown = renderPage(page);
    if (!check) {
      mkdirSync(`${docs}examples`, { recursive: true });
      writeFileSync(`${docs}${path}`, markdown);
      console.log(`Wrote ${String(page.examples.length)} examples to docs/${path}.`);
      continue;
    }
    const current = existsSync(`${docs}${path}`) ? readFileSync(`${docs}${path}`, 'utf8') : '';
    if (current !== markdown) {
      console.error(`docs/${path} is stale. Run \`pnpm --filter harness examples\`.`);
      stale += 1;
    } else {
      console.log(`docs/${path} matches ${String(page.examples.length)} samples.`);
    }
  }
  return stale === 0 ? 0 : 1;
}

process.exitCode = main();
