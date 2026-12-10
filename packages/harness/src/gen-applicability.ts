/**
 * Renders docs/applicability.md from docs/applicability.json, after checking
 * the table against the real plugin and config.
 *
 *   tsx src/gen-applicability.ts           write the markdown
 *   tsx src/gen-applicability.ts --check   fail if it's stale or the table is wrong
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import type { Linter } from 'eslint';
import config, { gaming, loud, spine } from 'eslint-config-mission-adjacent';
import plugin from 'eslint-plugin-mission-adjacent';

import { problems, render, toolRuleId } from './applicability.js';
import type { Layer, ResolvedRules, Rigor, StackResolver, Table } from './applicability.js';
import { configText as goConfigText, firingFolders, foldersFor } from './golangci.js';
import { folderOf, firingFolders as psFiringFolders, includedRules as psIncludedRules } from './psscriptanalyzer.js';
import { firesOnSample, sampledRules } from './squawk.js';

const docs = fileURLToPath(new URL('../../../docs/', import.meta.url));
const source = `${docs}applicability.json`;
const target = `${docs}applicability.md`;

/** Let ESLint do the file matching, so `files`-scoped blocks count the way they do in use. */
async function resolve(exported: Linter.Config[]): Promise<ResolvedRules> {
  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: exported });
  const resolved = await eslint.calculateConfigForFile('src/sample.ts');
  if (resolved === undefined) {
    throw new Error('No config matched src/sample.ts, so there are no rules to read');
  }
  return resolved.rules ?? {};
}

/**
 * Postgres asks squawk itself: a rule is on at a rigor when it fires on its own
 * bad sample under that rigor's config. sqlc vet has no config yet, so it's off.
 */
function postgresResolver(): StackResolver {
  const seen = new Map<string, boolean>();
  const squawkOn = (rule: string, rigor: Rigor): boolean => {
    const key = `${rigor} ${rule}`;
    const known = seen.get(key);
    if (known !== undefined) {
      return known;
    }
    const on = firesOnSample(rule, rigor);
    seen.set(key, on);
    return on;
  };
  return {
    // squawk has no layers.
    isOn: (tool, rule, at) => tool === 'squawk' && at !== 'gaming' && squawkOn(rule, at),
    strict: sampledRules()
      .filter((rule) => squawkOn(rule, 'strict'))
      .map((rule) => toolRuleId('squawk', rule)),
  };
}

/**
 * Go works like Postgres: a rule is on at a rigor when its bad sample fires
 * under that rigor's config. Rule names are sample folders, like `gosec-G115`.
 * A gaming rule fires with the layer at baseline and not at strict without it.
 * What strict runs comes from the config, so a linter with no sample still
 * needs a row.
 */
function goResolver(): StackResolver {
  const firing = new Map<string, Set<string>>();
  const firingAt = (rigor: Rigor, layers: readonly Layer[] = []): Set<string> => {
    const key = [rigor, ...layers].join('+');
    const known = firing.get(key) ?? firingFolders(rigor, layers);
    firing.set(key, known);
    return known;
  };
  const isOn = (rule: string, at: Rigor | Layer): boolean =>
    at === 'gaming'
      ? firingAt('baseline', ['gaming']).has(rule) && !firingAt('strict').has(rule)
      : firingAt(at).has(rule);
  return {
    isOn: (tool, rule, at) => tool === 'golangci-lint' && isOn(rule, at),
    strict: foldersFor(goConfigText('strict', ['gaming'])).map((folder) => toolRuleId('golangci-lint', folder)),
  };
}

/**
 * PowerShell works like Go: a rule is on at a rigor when its bad sample fires
 * under that rigor's settings. Rule names are sample folders, which are
 * PSScriptAnalyzer's names without the `PS`, like `AvoidUsingInvokeExpression`.
 * There are no layers. What strict runs comes from the settings file.
 */
function powershellResolver(): StackResolver {
  const firing = new Map<Rigor, Set<string>>();
  const firingAt = (rigor: Rigor): Set<string> => {
    const known = firing.get(rigor) ?? psFiringFolders(rigor);
    firing.set(rigor, known);
    return known;
  };
  return {
    isOn: (tool, rule, at) => tool === 'psscriptanalyzer' && at !== 'gaming' && firingAt(at).has(rule),
    strict: psIncludedRules('strict').map((rule) => toolRuleId('psscriptanalyzer', folderOf(rule))),
  };
}

async function main(): Promise<number> {
  // Not validated. A file with the wrong shape fails later with a worse error,
  // or renders `undefined` into the table.
  const table = JSON.parse(readFileSync(source, 'utf8')) as Table;
  const configs = {
    spine: await resolve(spine),
    default: await resolve(config),
    // `loud` alone names no files, so it only applies once something else claims .ts.
    loud: await resolve([...config, ...loud]),
    // Same for a layer: it's spread after the default.
    gaming: await resolve([...config, ...gaming]),
  };
  // Python ships no config yet, so it can't name a tool rule.
  const resolvers = { postgres: postgresResolver(), go: goResolver(), powershell: powershellResolver() };
  const found = problems(table, Object.keys(plugin.rules), configs, resolvers);
  if (found.length > 0) {
    console.error('docs/applicability.json disagrees with the code:');
    for (const problem of found) {
      console.error(`  ${problem}`);
    }
    return 1;
  }
  const markdown = render(table);
  if (!process.argv.includes('--check')) {
    writeFileSync(target, markdown);
    console.log(`Wrote ${table.rows.length} rows to docs/applicability.md.`);
    return 0;
  }
  if (readFileSync(target, 'utf8') !== markdown) {
    console.error('docs/applicability.md is stale. Run `pnpm --filter harness applicability`.');
    return 1;
  }
  console.log(`docs/applicability.md matches ${table.rows.length} rows.`);
  return 0;
}

process.exitCode = await main();
