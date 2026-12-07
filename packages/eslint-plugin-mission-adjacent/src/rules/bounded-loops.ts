/**
 * bounded-loops
 *
 * Power of 10 rule 2: every loop has a fixed upper bound.
 *
 * ESLint can't prove a loop terminates. Nothing that only reads syntax can. So
 * this flags the one shape that is infinite on its face:
 *
 *   while (true) { ... }           with no break, return or throw in the body
 *   do { ... } while (true)        same
 *   for (;;) { ... }               same
 *
 * `while (true) { if (done) break; }` is a normal event loop and passes. A bare
 * `break` inside a switch or an inner loop doesn't count, since it only leaves
 * that. Every loop with a real condition passes too, whether or not the
 * condition ever goes false. So it's a proxy.
 */
import type { TSESTree } from '@typescript-eslint/types';

import { createRule } from '../create-rule.js';

export type Options = [Record<string, never>];

export type MessageIds = 'unboundedLoop';

/** `while (true)` and `while (1)`. A variable that happens to be true is out of scope. */
function isAlwaysTrueTest(test: TSESTree.Expression): boolean {
  if (test.type === 'Literal') {
    return test.value === true || test.value === 1;
  }
  return false;
}

/** Where a statement sits inside the loop body, as far as `break` is concerned. */
interface Frame {
  readonly node: TSESTree.Statement;
  /** False inside a nested switch or loop, where a bare `break` stops there. */
  readonly bareBreakLeaves: boolean;
  /** Labels declared inside the body. Jumping to one of these stays in the loop. */
  readonly innerLabels: ReadonlySet<string>;
}

function isLoop(node: TSESTree.Node): node is
  | TSESTree.WhileStatement
  | TSESTree.DoWhileStatement
  | TSESTree.ForStatement
  | TSESTree.ForInStatement
  | TSESTree.ForOfStatement {
  return (
    node.type === 'WhileStatement' ||
    node.type === 'DoWhileStatement' ||
    node.type === 'ForStatement' ||
    node.type === 'ForInStatement' ||
    node.type === 'ForOfStatement'
  );
}

/** Labels written directly on this loop, as in `outer: while (true)`. */
function ownLabels(loop: TSESTree.Node): Set<string> {
  const labels = new Set<string>();
  let parent = loop.parent;
  while (parent?.type === 'LabeledStatement') {
    labels.add(parent.label.name);
    parent = parent.parent;
  }
  return labels;
}

function leavesLoop(node: TSESTree.Node, frame: Frame, own: ReadonlySet<string>): boolean {
  switch (node.type) {
    case 'ReturnStatement':
    case 'ThrowStatement':
      return true;
    case 'BreakStatement':
      return node.label === null ? frame.bareBreakLeaves : !frame.innerLabels.has(node.label.name);
    // `continue outer` past this loop leaves it. `continue` to this loop doesn't.
    case 'ContinueStatement':
      return (
        node.label !== null &&
        !frame.innerLabels.has(node.label.name) &&
        !own.has(node.label.name)
      );
    default:
      return false;
  }
}

function childFrames(frame: Frame): Frame[] {
  const { node } = frame;
  const same = (child: TSESTree.Statement): Frame => ({ ...frame, node: child });
  const nested = (child: TSESTree.Statement): Frame => ({ ...frame, node: child, bareBreakLeaves: false });

  if (isLoop(node)) {
    return [nested(node.body)];
  }
  switch (node.type) {
    case 'BlockStatement':
      return node.body.map(same);
    case 'IfStatement':
      return node.alternate === null ? [same(node.consequent)] : [same(node.consequent), same(node.alternate)];
    case 'SwitchStatement':
      return node.cases.flatMap((switchCase) => switchCase.consequent.map(nested));
    case 'TryStatement':
      return [node.block, node.handler?.body, node.finalizer ?? undefined]
        .filter((child) => child !== undefined)
        .map(same);
    case 'LabeledStatement':
      return [{ ...frame, node: node.body, innerLabels: new Set([...frame.innerLabels, node.label.name]) }];
    default:
      return [];
  }
}

/** Nested functions are skipped, because their returns are their own. */
function hasEscape(loop: TSESTree.Node, body: TSESTree.Statement): boolean {
  const own = ownLabels(loop);
  const stack: Frame[] = [{ node: body, bareBreakLeaves: true, innerLabels: new Set() }];
  while (stack.length > 0) {
    const frame = stack.pop();
    if (frame === undefined) {
      break;
    }
    if (leavesLoop(frame.node, frame, own)) {
      return true;
    }
    // One push per child. Spreading a 100k-statement body overflows the call stack.
    for (const child of childFrames(frame)) {
      stack.push(child);
    }
  }
  return false;
}

export const boundedLoops = createRule<Options, MessageIds>({
  name: 'bounded-loops',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Flag while (true), do-while (true) and for (;;) loops with no break, return or throw in the body (Power of 10 rule 2, obvious cases only).',
    },
    messages: {
      unboundedLoop:
        'Infinite loop ({{kind}}) with no break, return or throw in its body. Give it a way out, or disable this line and say why it runs forever.',
    },
    schema: [],
  },
  defaultOptions: [{}],
  create(context) {
    function report(node: TSESTree.Node, kind: string): void {
      context.report({ node, messageId: 'unboundedLoop', data: { kind } });
    }

    return {
      WhileStatement(node): void {
        if (isAlwaysTrueTest(node.test) && !hasEscape(node, node.body)) {
          report(node, 'while (true)');
        }
      },
      DoWhileStatement(node): void {
        if (isAlwaysTrueTest(node.test) && !hasEscape(node, node.body)) {
          report(node, 'do ... while (true)');
        }
      },
      // No test at all means always true.
      ForStatement(node): void {
        if (node.test === null && !hasEscape(node, node.body)) {
          report(node, 'for (;;)');
        }
      },
    };
  },
});
