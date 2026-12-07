/**
 * no-weak-random
 *
 * GLI-19 v4.0 §5.3.1, NV TS1 §1.400(2)(b), 25 CFR 547.14(c)(1): the RNG behind
 * a game outcome is cryptographically strong. Math.random promises nothing about
 * its algorithm, so reading it is flagged: `Math.random`, `Math['random']` and
 * `const { random } = Math`.
 *
 * A proxy. It can't tell outcome code from UI code, and it misses Math reached
 * through an alias and every third-party PRNG.
 */
import type { TSESTree } from '@typescript-eslint/types';

import { isGlobalNamed, memberName } from '../ast.js';
import { createRule } from '../create-rule.js';

export type Options = [Record<string, never>];

export type MessageIds = 'weakRandom';

/** The key of `{ key }`, `{ key: x }` or `{ 'key': x }` in a pattern. */
function patternKey(property: TSESTree.Property): string | undefined {
  const key = property.key;
  if (!property.computed && key.type === 'Identifier') {
    return key.name;
  }
  if (key.type === 'Literal' && typeof key.value === 'string') {
    return key.value;
  }
  return undefined;
}

/** What a destructuring pattern reads from: `= Math` on a declaration, an assignment or a default value. */
function patternSource(pattern: TSESTree.ObjectPattern): TSESTree.Node | null {
  const parent = pattern.parent;
  if (parent.type === 'VariableDeclarator' && parent.id === pattern) {
    return parent.init;
  }
  if ((parent.type === 'AssignmentExpression' || parent.type === 'AssignmentPattern') && parent.left === pattern) {
    return parent.right;
  }
  return null;
}

export const noWeakRandom = createRule<Options, MessageIds>({
  name: 'no-weak-random',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Flag reading Math.random, which makes no promise about its algorithm (GLI-19 §5.3.1, NV TS1 §1.400(2)(b), 25 CFR 547.14(c)(1)). Gaming layer only.',
    },
    messages: {
      weakRandom:
        'Math.random isn\'t cryptographically strong. Use crypto.randomInt or crypto.getRandomValues. If this never decides an outcome, disable the line and say so.',
    },
    schema: [],
  },
  defaultOptions: [{}],
  create(context) {
    function isGlobalMath(node: TSESTree.Node): boolean {
      return isGlobalNamed(context.sourceCode, node, 'Math');
    }

    return {
      MemberExpression(node): void {
        if (isGlobalMath(node.object) && memberName(node) === 'random') {
          context.report({ node, messageId: 'weakRandom' });
        }
      },
      ObjectPattern(node): void {
        const source = patternSource(node);
        if (source === null || !isGlobalMath(source)) {
          return;
        }
        for (const property of node.properties) {
          if (property.type === 'Property' && patternKey(property) === 'random') {
            context.report({ node: property, messageId: 'weakRandom' });
          }
        }
      },
    };
  },
});
