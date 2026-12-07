/**
 * no-unbounded-recursion
 *
 * Power of 10 rule 1 and AUTOSAR A7-5-2 ban recursion outright, direct or
 * indirect. JSF AV 119 bans it too, unless you can prove the stack holds
 * the deepest call.
 *
 * I don't ban it. Recursion with a base case is ordinary TypeScript. This flags
 * a function that calls itself before any `if`, `switch`, `throw` or plain
 * `return` in its body, which is what recursion with no base case looks like.
 * A self-call on the right of `&&`, `||` or `??` (or their assignments) or in a
 * branch of `?:` counts as guarded, and so does one after a loop or block with
 * a guard inside. The name is the function's own or the variable it's assigned
 * to, so arrows count.
 *
 * What it misses, and it's a lot:
 *   - a guard that exists but never fires
 *   - a calling b calling a
 *   - `this.foo()` calling itself, and methods in general
 *   - a self-call inside a nested function or callback
 *   - a self-call inside a loop, block or `try`
 */
import type { TSESTree } from '@typescript-eslint/types';

import { childrenOf, functionName, isFunctionNode, selfCalls } from '../ast.js';
import type { FunctionNode } from '../ast.js';
import { createRule } from '../create-rule.js';

export type MessageIds = 'unboundedRecursion';

type SelfCalls = ReadonlySet<TSESTree.Node>;

const SHORT_CIRCUIT_ASSIGNMENT = new Set(['&&=', '||=', '??=']);

/**
 * True if evaluating `node` always reaches a self-call. Only the test of a `?:`
 * and the left side of `&&`, `||`, `??` and their assignments always run, so
 * the other side is skipped. So are nested functions, which run later if at all.
 */
function alwaysCallsItself(node: TSESTree.Node | null, calls: SelfCalls): boolean {
  if (node === null || isFunctionNode(node)) {
    return false;
  }
  if (calls.has(node)) {
    return true;
  }
  if (node.type === 'ConditionalExpression') {
    return alwaysCallsItself(node.test, calls);
  }
  if (node.type === 'LogicalExpression') {
    return alwaysCallsItself(node.left, calls);
  }
  if (node.type === 'AssignmentExpression' && SHORT_CIRCUIT_ASSIGNMENT.has(node.operator)) {
    return alwaysCallsItself(node.left, calls);
  }
  return childrenOf(node).some((child) => alwaysCallsItself(child, calls));
}

/** Does this statement hold an `if`, `switch`, `return` or `throw` of its own? */
function containsGuard(node: TSESTree.Node): boolean {
  if (isFunctionNode(node)) {
    return false;
  }
  switch (node.type) {
    case 'IfStatement':
    case 'SwitchStatement':
    case 'ReturnStatement':
    case 'ThrowStatement':
      return true;
    default:
      return childrenOf(node).some(containsGuard);
  }
}

/**
 * Walk the top-level statements in order. A guard first means false. A
 * self-call first means true. A loop, block or `try` with a guard inside counts
 * as a guard. One without is passed over.
 */
function selfCallIsUnguarded(body: readonly TSESTree.Statement[], calls: SelfCalls): boolean {
  for (const statement of body) {
    switch (statement.type) {
      case 'IfStatement':
      case 'SwitchStatement':
      case 'ThrowStatement':
        return false;
      case 'ReturnStatement':
        // `return n * f(n - 1)` is the call. A return without one ends the function.
        return alwaysCallsItself(statement.argument, calls);
      case 'ExpressionStatement':
      case 'VariableDeclaration':
        if (alwaysCallsItself(statement, calls)) {
          return true;
        }
        break;
      default:
        if (containsGuard(statement)) {
          return false;
        }
        break;
    }
  }
  return false;
}

function isUnguarded(node: FunctionNode, calls: SelfCalls): boolean {
  if (node.body.type !== 'BlockStatement') {
    return alwaysCallsItself(node.body, calls);
  }
  return selfCallIsUnguarded(node.body.body, calls);
}

export const noUnboundedRecursion = createRule<[], MessageIds>({
  name: 'no-unbounded-recursion',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Flag a function that calls itself before any guard appears in its body (Power of 10 rule 1, direct recursion only).',
    },
    messages: {
      unboundedRecursion:
        "'{{name}}' calls itself before any if, switch, return or throw. With no base case in sight, the stack depth is anyone's guess. Add a guard, or disable this line and state the bound.",
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    function check(node: FunctionNode): void {
      const id = functionName(node);
      if (id === null) {
        return;
      }
      const calls = selfCalls(context.sourceCode, node);
      if (calls.size > 0 && isUnguarded(node, calls)) {
        context.report({
          node: id,
          messageId: 'unboundedRecursion',
          data: { name: id.name },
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
