/**
 * must-use-result
 *
 * JSF AV 115: if a function returns error information, test it.
 * AUTOSAR A0-1-2 and Power of 10 rule 7 say the same about any return value.
 *
 * typescript-eslint already catches a dropped promise. This catches a dropped
 * `Result`: a call, or an awaited call, standing alone as a statement, whose
 * type is one of the names in `types`. `void doThing()` is how you say you
 * meant to drop it.
 *
 * Matching is by type name, not structure. What it misses:
 *   - `const r = save();` where `r` is never read
 *   - `save().map(...)` where the mapped result is dropped
 *   - a result type under a name that isn't in `types`
 *
 * Needs type information.
 */
import type { TSESTree } from '@typescript-eslint/types';

import { createRule } from '../create-rule.js';
import { typeQueries } from '../types.js';
import type { TypeNames } from '../types.js';

export type Options = [
  {
    /** Type names that must not be dropped. Default `['Result']`. */
    types?: string[];
  },
];

export type MessageIds = 'dropped';

const DEFAULT_OPTIONS: Options[0] = {
  types: ['Result'],
};

function unchain(expression: TSESTree.Expression): TSESTree.Expression {
  return expression.type === 'ChainExpression' ? expression.expression : expression;
}

/** The call being made, with `?.` peeled off. Null if the statement isn't one. */
function callIn(expression: TSESTree.Expression): TSESTree.Expression | null {
  const inner = unchain(expression);
  if (
    inner.type === 'CallExpression' ||
    inner.type === 'NewExpression' ||
    inner.type === 'AwaitExpression'
  ) {
    return inner;
  }
  return null;
}

export const mustUseResult = createRule<Options, MessageIds>({
  name: 'must-use-result',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Flag a call whose returned Result is thrown away (JSF AV 115).',
      requiresTypeChecking: true,
    },
    messages: {
      dropped:
        'This returns a {{name}} and nothing reads it, so a failure here goes unnoticed. Handle it, or write `void` in front to drop it on purpose.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          types: {
            type: 'array',
            items: { type: 'string' },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [DEFAULT_OPTIONS],
  create(context, [options]) {
    const watched = new Set(options.types ?? DEFAULT_OPTIONS.types!);
    const types = typeQueries(context);

    // The checker can drop the `Result` alias from `Ok<T> | Err<E>`. Then the
    // union matches only if every member's name is in `types`, so list `Ok` and
    // `Err` too if that happens.
    function watchedName({ names, memberNames }: TypeNames): string | null {
      const direct = names.find((name) => watched.has(name));
      if (direct !== undefined) {
        return direct;
      }
      if (memberNames === null) {
        return null;
      }
      const members = memberNames.map((member) => member.find((name) => watched.has(name)));
      const first = members[0];
      if (first === undefined || members.includes(undefined)) {
        return null;
      }
      return first;
    }

    return {
      ExpressionStatement(node): void {
        const call = callIn(node.expression);
        if (call === null) {
          return;
        }
        for (const produced of types.producedTypeNames(call)) {
          const name = watchedName(produced);
          if (name !== null) {
            context.report({ node, messageId: 'dropped', data: { name } });
            return;
          }
        }
      },
    };
  },
});
