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
import config, { loud, spine } from 'eslint-config-mission-adjacent';
import plugin from 'eslint-plugin-mission-adjacent';

import { problems, render } from './applicability.js';
import type { ResolvedRules, Table } from './applicability.js';

const docs = fileURLToPath(new URL('../../../docs/', import.meta.url));
const source = `${docs}applicability.json`;
const target = `${docs}applicability.md`;

/** Let ESLint do the file matching, so `files`-scoped blocks count the way they do in use. */
async function resolve(exported: Linter.Config[]): Promise<ResolvedRules> {
  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: exported });
  const resolved = (await eslint.calculateConfigForFile('src/sample.ts')) as Linter.Config;
  return resolved.rules ?? {};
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
  };
  // No other stack ships a config yet, so none can name a tool rule.
  const found = problems(table, Object.keys(plugin.rules), configs, {});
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
