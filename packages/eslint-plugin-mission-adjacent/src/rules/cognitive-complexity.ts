/**
 * cognitive-complexity
 *
 * Not from a safety standard. None of them define this. The method is G. Ann
 * Campbell's Cognitive Complexity (SonarSource, rule S3776) and the default of
 * 15 is Sonar's. The message says so every time it fires.
 *
 * It's here because cyclomatic complexity punishes the wrong code: it scores a
 * flat run of field defaults above a deeply nested mess. The numbers are in
 * tests/fixtures/complexity.ts and the scoring is in the rule's doc.
 *
 * Misses: Campbell also charges recursion through other functions and
 * `this.method()`. This only sees a function calling its own name.
 *
 * The walk is recursive where cyclomatic's is a loop. It has to carry the
 * nesting depth and the parent operator down with it, and that's miserable to
 * do on a stack. It's a tree walk, so it ends.
 */
import type { TSESTree } from '@typescript-eslint/types';

import { childrenOf, isFunctionNode, selfCalls } from '../ast.js';
import type { FunctionNode } from '../ast.js';
import { createRule } from '../create-rule.js';

/** Sonar's default. There's no standard behind it, so there's no floor either. */
export const DEFAULT_THRESHOLD = 15;

export type Options = [{ max?: number }];

export type MessageIds = 'tooComplex';

type LogicalOperator = TSESTree.LogicalExpression['operator'];

function cognitiveComplexityOf(fnNode: TSESTree.Node): number {
  let total = 0;

  function score(node: TSESTree.Node, nesting: number, isRoot: boolean): void {
    if (isFunctionNode(node) && !isRoot) {
      scoreChildren(node, nesting + 1);
      return;
    }

    switch (node.type) {
      case 'BreakStatement':
      case 'ContinueStatement':
        if (node.label !== null) {
          total += 1;
        }
        return;
      case 'IfStatement':
        scoreIf(node, nesting);
        return;
      case 'ForStatement':
      case 'ForInStatement':
      case 'ForOfStatement':
      case 'WhileStatement':
      case 'DoWhileStatement':
      case 'SwitchStatement':
      case 'CatchClause':
      case 'ConditionalExpression':
        total += nesting + 1;
        scoreChildren(node, nesting + 1);
        return;
      case 'LogicalExpression':
        // Score the whole chain here. Falling through to the generic walk
        // would count the inner LogicalExpressions twice.
        scoreLogical(node, nesting, undefined);
        return;
      default:
        scoreChildren(node, nesting);
        return;
    }
  }

  function scoreIf(node: TSESTree.IfStatement, nesting: number): void {
    total += nesting + 1;
    score(node.test, nesting + 1, false);
    score(node.consequent, nesting + 1, false);
    if (node.alternate !== null) {
      scoreAlternate(node.alternate, nesting);
    }
  }

  // The easy one to get wrong. `else if` parses as an IfStatement sitting in
  // the alternate slot. Send it through scoreIf and it gets charged as a fresh
  // nested if, and a long ladder scores like a pyramid. Campbell charges it a
  // flat 1.
  function scoreAlternate(alternate: TSESTree.Node, nesting: number): void {
    total += 1;
    if (alternate.type === 'IfStatement') {
      score(alternate.test, nesting + 1, false);
      score(alternate.consequent, nesting + 1, false);
      if (alternate.alternate !== null) {
        scoreAlternate(alternate.alternate, nesting);
      }
    } else {
      score(alternate, nesting + 1, false);
    }
  }

  // +1 only when the operator changes from the one above it in the chain.
  function scoreLogical(
    node: TSESTree.LogicalExpression,
    nesting: number,
    parentOperator: LogicalOperator | undefined,
  ): void {
    if (node.operator !== parentOperator) {
      total += 1;
    }
    scoreOperand(node.left, nesting, node.operator);
    scoreOperand(node.right, nesting, node.operator);
  }

  function scoreOperand(
    operand: TSESTree.Node,
    nesting: number,
    chainOperator: LogicalOperator,
  ): void {
    if (operand.type === 'LogicalExpression') {
      scoreLogical(operand, nesting, chainOperator);
    } else {
      score(operand, nesting, false);
    }
  }

  function scoreChildren(node: TSESTree.Node, nesting: number): void {
    for (const child of childrenOf(node)) {
      score(child, nesting, false);
    }
  }

  score(fnNode, 0, true);
  return total;
}

export const cognitiveComplexity = createRule<Options, MessageIds>({
  name: 'cognitive-complexity',
  meta: {
    type: 'suggestion',
    docs: {
      description:
        "Flag a function whose cognitive complexity is over the limit (default 15, Sonar S3776). Campbell's method and Sonar's number, not a safety standard.",
    },
    messages: {
      tooComplex:
        "Cognitive complexity is {{complexity}}, limit is {{max}}. This is Campbell's method and Sonar's default (S3776), not a safety standard. Flatten the nesting or split the function.",
    },
    schema: [
      {
        type: 'object',
        properties: {
          max: {
            type: 'integer',
            minimum: 1,
            description:
              "Highest cognitive complexity allowed. Default 15, which is Sonar's number and nobody else's.",
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ max: DEFAULT_THRESHOLD }],
  create(context, [options]) {
    const max = options.max ?? DEFAULT_THRESHOLD;

    function check(node: FunctionNode): void {
      const complexity =
        cognitiveComplexityOf(node) + (selfCalls(context.sourceCode, node).size > 0 ? 1 : 0);
      if (complexity > max) {
        context.report({
          node,
          messageId: 'tooComplex',
          data: { complexity, max },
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
