/**
 * require-using
 *
 * AUTOSAR A18-5-2 bans naked new and delete so that memory always has an owner
 * that frees it. JPL D-60411 rule 9 wants the unlock in the same function as
 * the lock. Stretching that to every resource is my step, not theirs, and in
 * TypeScript the owner is `using`.
 *
 * Flags a local `const` or `let` holding something disposable (its type is
 * assignable to the global `Disposable` or `AsyncDisposable`) when the function
 * made it and neither releases it nor hands it on. What counts as handing it on
 * is listed in the rule's doc. It's generous, to keep the noise down.
 *
 * A method call on it inside a `finally`, like `close()`, still gets flagged,
 * with its own message: it works until someone adds a path that skips it, and
 * `using` can't be skipped. An explicit `x[Symbol.dispose]()` counts as released.
 *
 * Module-level declarations are left alone. A pool that lives as long as the
 * process is not a leak. Module level means not inside any function.
 *
 * Needs type information, TypeScript 5.4 or later, and `esnext.disposable` (or
 * a lib that includes it) in the tsconfig. Without that lib there's no
 * `Disposable` to check against and the rule reports nothing.
 */
import type { TSESLint } from '@typescript-eslint/utils';
import type { TSESTree } from '@typescript-eslint/types';

import { isFunctionNode } from '../ast.js';
import { createRule } from '../create-rule.js';
import { typeQueries } from '../types.js';
import type { OwnedName } from '../types.js';

export type Options = [
  {
    /**
     * More type names to leave alone even though they're disposable. A subclass
     * of one is left alone too. Adds to the Node handles, which are always skipped.
     */
    ignore?: string[];
  },
];

export type MessageIds = 'notReleased' | 'releasedByHand';

/**
 * Node's handles outlive the function that starts them on purpose, and
 * disposing a stream destroys it. Only types `@types/node` declares, so a
 * `Server` of your own still counts.
 */
const NODE_HANDLES = new Set([
  'Timeout',
  'Immediate',
  'Server',
  'Socket',
  'ChildProcess',
  'Worker',
  'Readable',
  'Writable',
  'Interface',
]);

const DEFAULT_OPTIONS: Options[0] = {
  ignore: [],
};

type Wrapper =
  | TSESTree.AwaitExpression
  | TSESTree.ChainExpression
  | TSESTree.TSAsExpression
  | TSESTree.TSNonNullExpression
  | TSESTree.TSSatisfiesExpression
  | TSESTree.TSTypeAssertion;

function isWrapper(node: TSESTree.Node): node is Wrapper {
  switch (node.type) {
    case 'AwaitExpression':
    case 'ChainExpression':
    case 'TSAsExpression':
    case 'TSNonNullExpression':
    case 'TSSatisfiesExpression':
    case 'TSTypeAssertion':
      return true;
    default:
      return false;
  }
}

/** Made here by a call, `new` or a literal, so it's this function's to release. */
function isCreated(init: TSESTree.Expression): boolean {
  let node: TSESTree.Node = init;
  while (isWrapper(node)) {
    node = node.type === 'AwaitExpression' ? node.argument : node.expression;
  }
  return (
    node.type === 'CallExpression' ||
    node.type === 'NewExpression' ||
    node.type === 'ObjectExpression'
  );
}

/**
 * The outermost expression that still evaluates to the variable's value:
 * through `as`, `!`, `await`, a branch of `?:` and either side of `&&`, `||`
 * and `??`.
 */
function valueOf(id: TSESTree.Node): TSESTree.Node {
  let node = id;
  for (;;) {
    const parent = node.parent;
    if (parent == null) {
      return node;
    }
    const passesThrough =
      isWrapper(parent) ||
      parent.type === 'LogicalExpression' ||
      (parent.type === 'ConditionalExpression' && parent.test !== node);
    if (!passesThrough) {
      return node;
    }
    node = parent;
  }
}

function isSymbolDispose(node: TSESTree.Expression): boolean {
  return (
    node.type === 'MemberExpression' &&
    !node.computed &&
    node.object.type === 'Identifier' &&
    node.object.name === 'Symbol' &&
    node.property.type === 'Identifier' &&
    (node.property.name === 'dispose' || node.property.name === 'asyncDispose')
  );
}

/** Does this use of the variable release it or pass it to someone else? */
function handsOff(id: TSESTree.Identifier | TSESTree.JSXIdentifier): boolean {
  const value = valueOf(id);
  const parent = value.parent;
  if (parent == null) {
    return false;
  }
  switch (parent.type) {
    case 'ReturnStatement':
    case 'YieldExpression':
    case 'SpreadElement':
    case 'ArrayExpression':
      return true;
    case 'CallExpression':
    case 'NewExpression':
      return parent.callee !== value;
    case 'AssignmentExpression':
      return parent.right === value;
    case 'VariableDeclarator':
      return parent.init === value;
    case 'Property':
      return parent.value === value;
    case 'ArrowFunctionExpression':
      return parent.body === value;
    case 'JSXExpressionContainer':
      // <Comp h={h} /> passes it as a prop. A child, <p>{h}</p>, only renders it.
      return parent.parent.type === 'JSXAttribute';
    case 'MemberExpression':
      // x[Symbol.dispose]()
      return parent.object === value && parent.computed && isSymbolDispose(parent.property);
    default:
      return false;
  }
}

function insideFinally(node: TSESTree.Node): boolean {
  let child: TSESTree.Node = node;
  for (let parent = node.parent; parent != null; parent = parent.parent) {
    if (parent.type === 'TryStatement' && parent.finalizer === child) {
      return true;
    }
    if (isFunctionNode(parent)) {
      return false;
    }
    child = parent;
  }
  return false;
}

/**
 * Not inside any function. A block, a namespace or a class `static {}` at the
 * top of a file runs once, like the rest of the module.
 */
function isModuleLevel(scope: TSESLint.Scope.Scope): boolean {
  for (let current: TSESLint.Scope.Scope | null = scope; current !== null; current = current.upper) {
    if (current.type === 'function') {
      return false;
    }
  }
  return true;
}

/** Any method call on it inside a `finally`. */
function isReleasedByHand(id: TSESTree.Identifier | TSESTree.JSXIdentifier): boolean {
  const member = id.parent;
  return (
    member.type === 'MemberExpression' &&
    member.object === id &&
    member.parent.type === 'CallExpression' &&
    member.parent.callee === member &&
    insideFinally(member.parent)
  );
}

export const requireUsing = createRule<Options, MessageIds>({
  name: 'require-using',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Flag a disposable held in a local variable that is neither declared with `using` nor handed to another owner (AUTOSAR A18-5-2).',
      requiresTypeChecking: true,
    },
    messages: {
      notReleased:
        "'{{name}}' is disposable and nothing here releases it. Declare it with `using` so it gets released on every path, including the ones that throw.",
      releasedByHand:
        "'{{name}}' is released by hand in a `finally`. `using` does the same on every path, and nobody can edit it out. Declare it with `using`.",
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignore: {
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
    const ignored = new Set(options.ignore ?? DEFAULT_OPTIONS.ignore!);
    const skip = ({ name, fromNode }: OwnedName): boolean =>
      ignored.has(name) || (fromNode && NODE_HANDLES.has(name));
    const types = typeQueries(context);

    function escapes(variable: TSESLint.Scope.Variable): boolean {
      const home = variable.scope.variableScope;
      return variable.references.some(
        (reference) =>
          // Read from another function means a closure captured it.
          reference.from.variableScope !== home || handsOff(reference.identifier),
      );
    }

    return {
      VariableDeclarator(node): void {
        if (node.init === null || node.id.type !== 'Identifier' || !isCreated(node.init)) {
          return;
        }
        const declaration = node.parent;
        if (declaration.kind === 'using' || declaration.kind === 'await using') {
          return;
        }
        if (!types.isDisposable(node.init, skip)) {
          return;
        }
        const [variable] = context.sourceCode.getDeclaredVariables(node);
        if (variable === undefined) {
          return;
        }
        if (isModuleLevel(variable.scope)) {
          return;
        }
        if (escapes(variable)) {
          return;
        }
        const byHand = variable.references.some((reference) => isReleasedByHand(reference.identifier));
        context.report({
          node: node.id,
          messageId: byHand ? 'releasedByHand' : 'notReleased',
          data: { name: node.id.name },
        });
      },
    };
  },
});
