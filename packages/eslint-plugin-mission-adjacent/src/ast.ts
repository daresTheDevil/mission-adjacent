import type { TSESTree } from '@typescript-eslint/types';
import { ASTUtils } from '@typescript-eslint/utils';
import type { TSESLint } from '@typescript-eslint/utils';

export function isNode(value: unknown): value is TSESTree.Node {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { type?: unknown }).type === 'string'
  );
}

export function isFunctionNode(node: TSESTree.Node): boolean {
  return (
    node.type === 'FunctionDeclaration' ||
    node.type === 'FunctionExpression' ||
    node.type === 'ArrowFunctionExpression'
  );
}

export type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

/** The name a function is called by: its own, or the variable it's assigned to. Methods get null. */
export function functionName(node: FunctionNode): TSESTree.Identifier | null {
  if (node.type !== 'ArrowFunctionExpression' && node.id !== null) {
    return node.id;
  }
  const parent = node.parent;
  if (
    parent.type === 'VariableDeclarator' &&
    parent.init === node &&
    parent.id.type === 'Identifier'
  ) {
    return parent.id;
  }
  if (
    parent.type === 'AssignmentExpression' &&
    parent.operator === '=' &&
    parent.right === node &&
    parent.left.type === 'Identifier'
  ) {
    return parent.left;
  }
  return null;
}

/**
 * The calls inside `node` that go to the function itself. Scope analysis, not a
 * name match, so a parameter or inner function with the same name doesn't count.
 */
export function selfCalls(
  sourceCode: Readonly<TSESLint.SourceCode>,
  node: FunctionNode,
): Set<TSESTree.Node> {
  const calls = new Set<TSESTree.Node>();
  const name = functionName(node);
  if (name === null) {
    return calls;
  }
  // An assignment declares nothing, so `later = () => later()` looks the name up instead.
  const variable =
    name.parent.type === 'AssignmentExpression'
      ? ASTUtils.findVariable(sourceCode.getScope(name), name)
      : sourceCode.getDeclaredVariables(name.parent).find((candidate) => candidate.name === name.name);
  const [start, end] = node.range;
  for (const { identifier } of variable?.references ?? []) {
    const call = identifier.parent;
    if (
      identifier.range[0] >= start &&
      identifier.range[1] <= end &&
      call?.type === 'CallExpression' &&
      call.callee === identifier
    ) {
      calls.add(call);
    }
  }
  return calls;
}

/**
 * Every direct child node, skipping the `parent` back-reference. Don't call it
 * on `Program`: its tokens and comments have a `type` too and pass for nodes.
 */
export function childrenOf(node: TSESTree.Node): TSESTree.Node[] {
  const children: TSESTree.Node[] = [];
  for (const key of Object.keys(node)) {
    if (key === 'parent') {
      continue;
    }
    const value = (node as unknown as Record<string, unknown>)[key];
    if (isNode(value)) {
      children.push(value);
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (isNode(item)) {
          children.push(item);
        }
      }
    }
  }
  return children;
}

/** `name` with nothing in scope declaring it, so it's the global. A local or a parameter by that name is someone else's. */
export function isGlobalNamed(
  sourceCode: Readonly<TSESLint.SourceCode>,
  node: TSESTree.Node,
  name: string,
): node is TSESTree.Identifier {
  if (node.type !== 'Identifier' || node.name !== name) {
    return false;
  }
  const variable = ASTUtils.findVariable(sourceCode.getScope(node), node);
  return variable === null || variable.defs.length === 0;
}

/** The key of `obj.key`, `obj['key']` or `` obj[`key`] ``. Undefined when it can't be read. */
export function memberName(node: TSESTree.MemberExpression): string | undefined {
  const key = node.property;
  if (!node.computed) {
    return key.type === 'Identifier' ? key.name : undefined;
  }
  if (key.type === 'Literal' && typeof key.value === 'string') {
    return key.value;
  }
  if (key.type === 'TemplateLiteral' && key.expressions.length === 0) {
    return key.quasis[0]?.value.cooked ?? undefined;
  }
  return undefined;
}
