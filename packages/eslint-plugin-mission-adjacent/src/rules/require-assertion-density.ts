/**
 * require-assertion-density
 *
 * Power of 10 rule 5 asks for an average of at least two assertions per
 * function. This asks it of every function over a few statements, which is
 * stricter. Averages can't be checked one function at a time.
 *
 * Counts them. That's all it does. Whether they assert anything worth asserting
 * is a question for whoever reviews the code.
 *
 * Two things count:
 *   - a call to a name in `assertionNames` (`assert`, `assert.ok`, `invariant`...)
 *   - a guard clause that throws: `if (cond) throw ...`
 *
 * The second is there because that's how preconditions get written in
 * TypeScript. Without it the rule would only suit people who write C.
 *
 * Only top-level statements count. An assert inside an `if`, a loop or a `try`
 * doesn't, nor does `await assert(...)` or a test's `expect`.
 */
import type { TSESTree } from '@typescript-eslint/types';

import { createRule } from '../create-rule.js';

export type Options = [
  {
    /** Assertions a function needs. Default 2, from Power of 10. */
    minAssertions?: number;
    /** Functions with fewer statements than this are skipped. Default 3. */
    minStatements?: number;
    /** Callee names that count. Member calls match the full path (`assert.ok`). */
    assertionNames?: string[];
    /** Count `if (cond) throw ...` as an assertion. Default true. */
    countThrowGuards?: boolean;
  },
];

export type MessageIds = 'tooFewAssertions';

const DEFAULT_OPTIONS: Options[0] = {
  minAssertions: 2,
  minStatements: 3,
  assertionNames: ['assert', 'assert.ok', 'assertNever', 'invariant'],
  countThrowGuards: true,
};

type SubjectFunction =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

/** `assert.ok` for `assert.ok(...)`. Null for anything computed. */
function calleeName(callee: TSESTree.Node): string | null {
  if (callee.type === 'Identifier') {
    return callee.name;
  }
  if (callee.type === 'MemberExpression' && !callee.computed) {
    const object = calleeName(callee.object);
    if (object === null || callee.property.type !== 'Identifier') {
      return null;
    }
    return `${object}.${callee.property.name}`;
  }
  return null;
}

function isThrowGuard(statement: TSESTree.Statement): boolean {
  if (statement.type !== 'IfStatement') {
    return false;
  }
  const { consequent } = statement;
  if (consequent.type === 'ThrowStatement') {
    return true;
  }
  return (
    consequent.type === 'BlockStatement' &&
    consequent.body.length === 1 &&
    consequent.body[0]?.type === 'ThrowStatement'
  );
}

export const requireAssertionDensity = createRule<Options, MessageIds>({
  name: 'require-assertion-density',
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require a minimum number of assertions in any function big enough to need them (Power of 10 rule 5).',
    },
    messages: {
      tooFewAssertions:
        'Function has {{found}} assertion(s), needs {{required}}. Assert what it expects of its inputs and its results.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          minAssertions: { type: 'integer', minimum: 0 },
          minStatements: { type: 'integer', minimum: 0 },
          assertionNames: {
            type: 'array',
            items: { type: 'string' },
            uniqueItems: true,
          },
          countThrowGuards: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [DEFAULT_OPTIONS],
  create(context, [options]) {
    const minAssertions = options.minAssertions ?? DEFAULT_OPTIONS.minAssertions!;
    const minStatements = options.minStatements ?? DEFAULT_OPTIONS.minStatements!;
    const countThrowGuards =
      options.countThrowGuards ?? DEFAULT_OPTIONS.countThrowGuards!;
    const assertionNames = new Set(
      options.assertionNames ?? DEFAULT_OPTIONS.assertionNames!,
    );

    // Top-level statements only. A nested function gets counted on its own, so
    // a helper's asserts don't get credited to the function around it.
    function countAssertions(body: TSESTree.Statement[]): number {
      let count = 0;
      for (const statement of body) {
        if (
          statement.type === 'ExpressionStatement' &&
          statement.expression.type === 'CallExpression'
        ) {
          const name = calleeName(statement.expression.callee);
          if (name !== null && assertionNames.has(name)) {
            count += 1;
            continue;
          }
        }
        if (countThrowGuards && isThrowGuard(statement)) {
          count += 1;
        }
      }
      return count;
    }

    function check(node: SubjectFunction): void {
      // `x => x + 1` has no statements to look at.
      if (node.body.type !== 'BlockStatement') {
        return;
      }
      const statements = node.body.body;
      if (statements.length < minStatements) {
        return;
      }
      const found = countAssertions(statements);
      if (found < minAssertions) {
        context.report({
          node,
          messageId: 'tooFewAssertions',
          data: { found, required: minAssertions },
        });
      }
    }

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
