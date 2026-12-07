/**
 * require-disable-reason
 *
 * An eslint-disable comment or an inline rule config names its rules and says
 * why after ` -- `. Same as golangci-lint's nolintlint with require-specific
 * and require-explanation. The idea is mine, not a standard's.
 *
 * Comments are read the way @eslint/plugin-kit's parseDirective reads them, so
 * this and ESLint agree on what a directive is. A test holds that against
 * ESLint's own parser.
 *
 * A blanket `/* eslint-disable *\/` or `// eslint-disable-line` hides this
 * rule's report about itself, since ESLint applies it first. A blanket
 * `eslint-disable-next-line` only covers the next line, so it's caught.
 */
import type { TSESTree } from '@typescript-eslint/utils';

import { createRule } from '../create-rule.js';

export type Options = [];

export type MessageIds = 'noReason' | 'noRules';

const LABEL = /^([a-z]+(?:-[a-z]+)*)(?:\s|$)/u;
const SEPARATOR = /\s-{2,}\s/u;

const LINE_DISABLES = new Set(['eslint-disable-line', 'eslint-disable-next-line']);
const DISABLES = new Set(['eslint-disable', ...LINE_DISABLES]);
const INLINE_CONFIG = 'eslint';

export interface Directive {
  readonly label: string;
  /** The rule list or rule config, trimmed. */
  readonly value: string;
  /** Whatever follows ` -- `, trimmed. Empty when there's none. */
  readonly justification: string;
}

/** Splits a comment's text into label, value and justification, or undefined if it isn't one. */
export function parseDirective(text: string): Directive | undefined {
  const separator = SEPARATOR.exec(text);
  const directivePart = (separator === null ? text : text.slice(0, separator.index)).trim();
  const justification = separator === null ? '' : text.slice(separator.index + separator[0].length).trim();
  const label = LABEL.exec(directivePart)?.[1];
  if (label === undefined) {
    return undefined;
  }
  return { label, value: directivePart.slice(label.length).trim(), justification };
}

const QUOTED = /^(['"]?)(.*)\1$/su;

/**
 * The rule ids in a disable's list, read the way ESLint's parseListConfig reads
 * them: split on commas, trimmed, one pair of quotes stripped. ESLint treats an
 * empty list as every rule.
 */
export function ruleIds(value: string): string[] {
  const ids = value.split(',').map((name) => name.trim().replace(QUOTED, '$2'));
  return [...new Set(ids.filter((id) => id !== ''))];
}

/** A line comment can only carry the two line disables. Anything else in one is plain text to ESLint. */
function counts(comment: TSESTree.Comment, label: string): boolean {
  if (comment.type === 'Line') {
    return LINE_DISABLES.has(label);
  }
  return DISABLES.has(label) || label === INLINE_CONFIG;
}

export interface Found {
  readonly comment: TSESTree.Comment;
  readonly directive: Directive;
}

/** The disables and inline rule configs among these comments. `eslint-enable` and globals aren't included. */
export function readDirectives(comments: readonly TSESTree.Comment[]): Found[] {
  const found: Found[] = [];
  for (const comment of comments) {
    const directive = parseDirective(comment.value);
    if (directive !== undefined && counts(comment, directive.label)) {
      found.push({ comment, directive });
    }
  }
  return found;
}

export const requireDisableReason = createRule<Options, MessageIds>({
  name: 'require-disable-reason',
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require eslint-disable comments and inline rule configs to name their rules and give a reason after " -- ".',
    },
    messages: {
      noReason:
        '`{{directive}}` gives no reason. Say why after ` -- `, so a reviewer can tell what was waved through.',
      noRules:
        '`{{directive}}` names no rule, so it turns off every rule. Name the ones it is for, and say why after ` -- `.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    return {
      Program(): void {
        for (const { comment, directive } of readDirectives(context.sourceCode.getAllComments())) {
          const data = { directive: directive.label };
          if (DISABLES.has(directive.label) && ruleIds(directive.value).length === 0) {
            context.report({ loc: comment.loc, messageId: 'noRules', data });
          } else if (directive.justification === '') {
            context.report({ loc: comment.loc, messageId: 'noReason', data });
          }
        }
      },
    };
  },
});
