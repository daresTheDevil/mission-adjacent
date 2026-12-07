/**
 * must-use-result
 *
 * JSF AV 115: if a function returns error information, test it.
 * AUTOSAR A0-1-2 and Power of 10 rule 7 say the same about any return value.
 *
 * typescript-eslint already catches a dropped promise. This catches a dropped
 * `Result`: a call, or an awaited call, whose value a statement throws away,
 * and whose type is one of the names in `types`. `void doThing()` is how you
 * say you meant to drop it.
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

/** Peels off `?.`, `!`, `as` and `satisfies`, which don't change whether a value gets read. */
function unwrap(expression: TSESTree.Expression): TSESTree.Expression {
  let current = expression;
  while (
    current.type === 'ChainExpression' ||
    current.type === 'TSNonNullExpression' ||
    current.type === 'TSAsExpression' ||
    current.type === 'TSSatisfiesExpression' ||
    current.type === 'TSTypeAssertion'
  ) {
    current = current.expression;
  }
  return current;
}

/**
 * The calls whose value a statement throws away: the statement itself, both
 * branches of `?:`, the right of `&&`, `||` and `??`, and every part of `a, b`.
 */
function droppedCalls(expression: TSESTree.Expression): TSESTree.Expression[] {
  const inner = unwrap(expression);
  switch (inner.type) {
    case 'CallExpression':
    case 'NewExpression':
    case 'AwaitExpression':
    case 'TaggedTemplateExpression':
      return [inner];
    case 'ConditionalExpression':
      return [...droppedCalls(inner.consequent), ...droppedCalls(inner.alternate)];
    case 'LogicalExpression':
      return droppedCalls(inner.right);
    case 'SequenceExpression':
      return inner.expressions.flatMap(droppedCalls);
    default:
      return [];
  }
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
        for (const call of droppedCalls(node.expression)) {
          const name = types.producedTypeNames(call).map(watchedName).find((found) => found !== null) ?? null;
          if (name !== null) {
            context.report({ node: call, messageId: 'dropped', data: { name } });
          }
        }
      },
    };
  },
});
