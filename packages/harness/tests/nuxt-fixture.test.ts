import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';
import missionAdjacent, { gaming, loud, untyped, vue } from 'eslint-config-mission-adjacent';
import pluginVue from 'eslint-plugin-vue';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

const FIXTURE = fileURLToPath(new URL('../fixtures/nuxt', import.meta.url));
const COMPONENT = 'app/components/Counter.vue';
const DICE = 'app/components/Dice.vue';
const QUERY_FILE = 'server/api/query.ts';
const TEST_FILE = 'tests/counter.test.ts';
const SERVER_FILE = 'server/api/codes.ts';

// Roughly what @nuxt/eslint sets up before a repo adds anything. The real one
// needs a generated .nuxt, so this stands in for it.
const nuxtBase = defineConfig(...pluginVue.configs['flat/recommended'], {
  files: ['**/*.vue'],
  languageOptions: { parserOptions: { parser: tseslint.parser } },
});

const typed: Linter.Config = {
  languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: FIXTURE } },
};

// The repo's own setting. It goes after the config, the way adopting.md says.
const repoOverride: Linter.Config = {
  rules: { '@typescript-eslint/no-extraneous-class': 'off' },
};

function wired(...extra: Linter.Config[][]): Linter.Config[] {
  return defineConfig(
    nuxtBase,
    missionAdjacent,
    vue,
    ...extra,
    typed,
    { files: ['tests/**'], extends: [untyped] },
    repoOverride,
  );
}

async function lint(config: Linter.Config[]): Promise<Map<string, Linter.LintMessage[]>> {
  const eslint = new ESLint({ cwd: FIXTURE, overrideConfigFile: true, overrideConfig: config });
  const results = await eslint.lintFiles(['.']);
  return new Map(results.map((r) => [path.relative(FIXTURE, r.filePath), r.messages]));
}

function messagesFor(results: Map<string, Linter.LintMessage[]>, file: string): Linter.LintMessage[] {
  const messages = results.get(file);
  if (messages === undefined) {
    throw new Error(`${file} wasn't linted`);
  }
  return messages;
}

function fatals(results: Map<string, Linter.LintMessage[]>): string[] {
  return [...results].flatMap(([file, messages]) =>
    messages.filter((m) => m.fatal === true).map((m) => `${file}: ${m.message}`),
  );
}

function rules(messages: Linter.LintMessage[]): Set<string | null> {
  return new Set(messages.map((m) => m.ruleId));
}

describe('the config in a Nuxt-shaped repo', () => {
  it('leaves .vue files to the Vue parser', async () => {
    const config = defineConfig(nuxtBase, missionAdjacent, typed);
    const eslint = new ESLint({ cwd: FIXTURE, overrideConfigFile: true, overrideConfig: config });
    const resolved = (await eslint.calculateConfigForFile(COMPONENT)) as Linter.Config;
    expect(resolved.languageOptions?.parser?.meta?.name).toBe('vue-eslint-parser');
  });

  it('runs syntax and type-aware rules inside <script setup>', async () => {
    const found = rules(messagesFor(await lint(wired()), COMPONENT));
    expect(found).toContain('mission-adjacent/bounded-loops');
    expect(found).toContain('mission-adjacent/must-use-result');
  });

  it("keeps no-useless-assignment on, and it doesn't flag a binding only the template reads", async () => {
    const eslint = new ESLint({ cwd: FIXTURE, overrideConfigFile: true, overrideConfig: wired() });
    const resolved = (await eslint.calculateConfigForFile(COMPONENT)) as Linter.Config;
    expect(resolved.rules?.['no-useless-assignment']).toEqual([2]);

    const found = rules(messagesFor(await lint(wired()), COMPONENT));
    expect(found).not.toContain('no-useless-assignment');
  });

  it('turns the type-aware rules off where there are no types', async () => {
    const results = await lint(wired());
    expect(fatals(results)).toEqual([]);
    expect(rules(messagesFor(results, TEST_FILE))).not.toContain('mission-adjacent/must-use-result');
  });

  it('keeps a rule the repo turned off after the config', async () => {
    const found = rules(messagesFor(await lint(wired()), SERVER_FILE));
    expect(found).not.toContain('@typescript-eslint/no-extraneous-class');
  });

  it('adds loud without breaking anything', async () => {
    expect(fatals(await lint(wired(loud)))).toEqual([]);
  });

  it("leaves a cast alone when it picks a generic's type", async () => {
    const eslint = new ESLint({ cwd: FIXTURE, overrideConfigFile: true, overrideConfig: wired() });
    for (const file of [QUERY_FILE, COMPONENT]) {
      const resolved = (await eslint.calculateConfigForFile(file)) as Linter.Config;
      expect(resolved.rules?.['@typescript-eslint/no-unnecessary-type-assertion'], file).toEqual([0]);
    }
    const found = rules(messagesFor(await lint(wired()), QUERY_FILE));
    expect(found).not.toContain('@typescript-eslint/no-unnecessary-type-assertion');
  });

  it('flags Math.random in a .vue script only once gaming is spread after vue', async () => {
    expect(rules(messagesFor(await lint(wired()), DICE))).not.toContain('mission-adjacent/no-weak-random');

    const results = await lint(wired(gaming));
    expect(fatals(results)).toEqual([]);
    expect(rules(messagesFor(results, DICE))).toContain('mission-adjacent/no-weak-random');
  });
});
