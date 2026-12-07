/**
 * cyclomatic-complexity
 *
 * JSF AV 3: cyclomatic complexity of 20 or less. McCabe's own number was
 * 10. NIST SP 500-235 says 10, or 15 with a written reason. NASA NPR 7150.2D
 * (SWE-220) caps safety-critical code at 15. The default here is 20 because it's
 * the loosest of the published numbers and so the least annoying.
 *
 * Counts exactly what ESLint's own `complexity` rule counts, and a test holds it
 * to that: start at 1, add 1 for each if, case, loop, catch, ternary, `&&` /
 * `||` / `??`, `&&=` / `||=` / `??=`, default value, and `?.`. Class field
 * initializers and static blocks are scored on their own, like functions.
 *
 * Known problem: a function that defaults forty fields with `a || b || ''`
 * scores over 80 and is perfectly readable. Plain CC can't tell that from
 * real nesting. `cognitive-complexity` exists because of this. JSF AV also waves
 * through a big dispatch switch, and this rule doesn't, so disable the line for
 * those.
 *
 * Set `max` below 10 and the message stops citing a standard, because no
 * standard asks for that.
 */
import type { TSESTree } from '@typescript-eslint/types';

import { childrenOf, isFunctionNode } from '../ast.js';
import { createRule } from '../create-rule.js';

/** The published limits. Anything else is your own number. */
export const PUBLISHED_LIMITS = {
  mccabe: 10,
  nasa: 15,
  jsf: 20,
} as const;

export const DEFAULT_THRESHOLD = PUBLISHED_LIMITS.jsf;

const LOWEST_PUBLISHED = PUBLISHED_LIMITS.mccabe;

export type Options = [{ max?: number }];

export type MessageIds =
  | 'tooComplex'
  | 'tooComplexOwnLimit'
  | 'ownLimit';

const LOGICAL_ASSIGNMENT = new Set(['&&=', '||=', '??=']);

/** Functions and static blocks get scored by their own visitor, not their parent's. */
function startsOwnUnit(node: TSESTree.Node): boolean {
  return isFunctionNode(node) || node.type === 'StaticBlock';
}

function addsBranch(node: TSESTree.Node): boolean {
  switch (node.type) {
    case 'IfStatement':
    case 'ForStatement':
    case 'ForInStatement':
    case 'ForOfStatement':
    case 'WhileStatement':
    case 'DoWhileStatement':
    case 'CatchClause':
    case 'ConditionalExpression':
    case 'LogicalExpression':
    case 'AssignmentPattern':
      return true;
    // `default` has no test and adds nothing.
    case 'SwitchCase':
      return node.test !== null;
    case 'AssignmentExpression':
      return LOGICAL_ASSIGNMENT.has(node.operator);
    case 'MemberExpression':
    case 'CallExpression':
      return node.optional;
    default:
      return false;
  }
}

/** A field's initializer is its own unit, but a computed key still belongs to the class. */
function childrenInUnit(node: TSESTree.Node): TSESTree.Node[] {
  if (node.type === 'PropertyDefinition' || node.type === 'AccessorProperty') {
    return childrenOf(node).filter((child) => child !== node.value);
  }
  return childrenOf(node);
}

/** McCabe complexity of one function, field initializer or static block. */
function complexityOf(unit: TSESTree.Node): number {
  let complexity = 1;
  const stack: TSESTree.Node[] = [unit];

  while (stack.length > 0) {
    const node = stack.pop();
    if (node === undefined) {
      break;
    }
    if (node !== unit && startsOwnUnit(node)) {
      continue;
    }
    if (addsBranch(node)) {
      complexity += 1;
    }
    // One push per child. Spreading a 100k-element array literal overflows the call stack.
    for (const child of childrenInUnit(node)) {
      stack.push(child);
    }
  }

  return complexity;
}

export const cyclomaticComplexity = createRule<Options, MessageIds>({
  name: 'cyclomatic-complexity',
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Flag a function whose cyclomatic complexity is over the limit (default 20, JSF AV 3).',
    },
    messages: {
      // Two violation messages on purpose. Only the first names a standard, and
      // only at a max of 10 or more, where some standard goes.
      tooComplex:
        'Cyclomatic complexity is {{complexity}}, limit is {{max}}. The default of 20 is JSF AV 3. Split the function. A flat dispatch switch is the one case JSF AV lets through, so disable the line for that and nothing else.',
      tooComplexOwnLimit:
        'Cyclomatic complexity is {{complexity}}, over your limit of {{max}}. No published standard goes below {{floor}}. That number is yours.',
      ownLimit:
        'max is {{max}}, below the lowest published limit of {{floor}}. Fine, but the number is yours. Nothing this rule reports under it comes from a standard.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          max: {
            type: 'integer',
            minimum: 1,
            description:
              'Highest complexity allowed. Published values: 10 (McCabe, NIST), 15 (NASA NPR 7150.2D), 20 (JSF AV, the default).',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ max: DEFAULT_THRESHOLD }],
  create(context, [options]) {
    const max = options.max ?? DEFAULT_THRESHOLD;
    const atOrAbovePublished = max >= LOWEST_PUBLISHED;

    // Said once per file, on top of the per-violation message.
    let warnedOwnLimit = false;
    function warnOwnLimitOnce(node: TSESTree.Node): void {
      if (!atOrAbovePublished && !warnedOwnLimit) {
        warnedOwnLimit = true;
        context.report({
          node,
          messageId: 'ownLimit',
          data: { max, floor: LOWEST_PUBLISHED },
        });
      }
    }

    function check(node: TSESTree.Node): void {
      warnOwnLimitOnce(node);
      const complexity = complexityOf(node);
      if (complexity > max) {
        context.report({
          node,
          messageId: atOrAbovePublished ? 'tooComplex' : 'tooComplexOwnLimit',
          data: { complexity, max, floor: LOWEST_PUBLISHED },
        });
      }
    }

    // A function-valued field is scored as the function. The initializer around
    // it has nothing else in it.
    function checkInitializer(
      node: TSESTree.PropertyDefinition | TSESTree.AccessorProperty,
    ): void {
      if (node.value !== null && !isFunctionNode(node.value)) {
        check(node.value);
      }
    }

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
      StaticBlock: check,
      PropertyDefinition: checkInitializer,
      AccessorProperty: checkInitializer,
    };
  },
});
