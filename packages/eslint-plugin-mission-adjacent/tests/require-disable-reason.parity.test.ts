import { test } from '@fast-check/vitest';
import type { TSESTree } from '@typescript-eslint/utils';
import { Linter } from 'eslint';
import type { Rule } from 'eslint';
import * as fc from 'fast-check';
import tseslint from 'typescript-eslint';
import { expect } from 'vitest';

import { readDirectives } from '../src/rules/require-disable-reason.js';

/**
 * The rule reads directive comments itself, because ESLint 8 has no API for
 * them. ESLint 10's SourceCode does. This holds the two to the same answer:
 * which comments are disables or inline rule configs, and what rule list and
 * reason each one has. `global` and `exported` are left out: neither side
 * treats them as disables, and a bad global would show up as a config problem.
 */

interface Seen {
  readonly line: number;
  readonly kind: string;
  readonly value: string;
  readonly justification: string;
}

/** ESLint 10's own SourceCode methods. Not in any published type. */
interface DirectiveSource {
  getDisableDirectives(): {
    directives: { type: string; value: string; justification: string; node: { loc: TSESTree.SourceLocation } }[];
  };
  applyInlineConfig(): {
    configs: { loc: TSESTree.SourceLocation }[];
    problems: { loc: TSESTree.SourceLocation }[];
  };
}

function read(code: string): { eslint: Seen[]; ours: Seen[] } {
  const eslint: Seen[] = [];
  const ours: Seen[] = [];
  const probe: Rule.RuleModule = {
    create(context) {
      return {
        Program(): void {
          const source = context.sourceCode as unknown as DirectiveSource;
          for (const d of source.getDisableDirectives().directives) {
            if (d.type !== 'enable') {
              eslint.push({ line: d.node.loc.start.line, kind: d.type, value: d.value, justification: d.justification });
            }
          }
          // A config ESLint can't parse comes back as a problem, not a config.
          // It's still a config comment, and the rule still wants a reason on it.
          const inline = source.applyInlineConfig();
          for (const { loc } of [...inline.configs, ...inline.problems]) {
            eslint.push({ line: loc.start.line, kind: 'config', value: '', justification: '' });
          }
          const comments = context.sourceCode.getAllComments() as unknown as TSESTree.Comment[];
          for (const { comment, directive } of readDirectives(comments)) {
            const config = directive.label === 'eslint';
            ours.push({
              line: comment.loc.start.line,
              kind: config ? 'config' : directive.label.slice('eslint-'.length),
              value: config ? '' : directive.value,
              justification: config ? '' : directive.justification,
            });
          }
        },
      };
    },
  };
  new Linter().verify(
    code,
    {
      files: ['**/*.ts'],
      languageOptions: { parser: tseslint.parser },
      plugins: { probe: { rules: { probe } } },
      rules: { 'probe/probe': 'error' },
      linterOptions: { reportUnusedDisableDirectives: 'off', reportUnusedInlineConfigs: 'off' },
    },
    { filename: 'sample.ts' },
  );
  const byLine = (a: Seen, b: Seen): number => a.line - b.line || a.kind.localeCompare(b.kind);
  return { eslint: eslint.sort(byLine), ours: ours.sort(byLine) };
}

const label = fc.constantFrom(
  'eslint-disable',
  'eslint-disable-line',
  'eslint-disable-next-line',
  'eslint-enable',
  'eslint',
  'eslintdisable',
  'Eslint-disable',
);
const rules = fc.constantFrom('', 'no-console', 'no-console, no-alert', 'no-console: off', 'max-params: ["error", 9]');
const separator = fc.constantFrom('', ' -- ', ' --- ', ' --', '-- ', ' - ', '\t--\t', ' -- -- ');
const reason = fc.constantFrom('', 'why', 'it -- has dashes', '  padded  ');
const space = fc.constantFrom('', ' ', '  ', '\t');

const comment = fc
  .tuple(fc.boolean(), space, label, space, rules, separator, reason, space)
  .map(([line, before, l, mid, r, sep, why, after]) => {
    const text = `${before}${l}${r === '' ? '' : mid === '' ? ' ' : mid}${r}${sep}${why}${after}`;
    return line ? `// ${text}` : `/*${text}*/`;
  });

test.prop([fc.array(comment, { minLength: 1, maxLength: 6 })], { numRuns: 300 })(
  'finds the same directives as ESLint 10, with the same rule list and reason',
  (comments) => {
    const code = comments.map((text, i) => `${text}\nconst v${String(i)} = ${String(i)};`).join('\n');
    const { eslint, ours } = read(code);
    expect(ours).toEqual(eslint);
  },
);
