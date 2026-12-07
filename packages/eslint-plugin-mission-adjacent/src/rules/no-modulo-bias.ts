/**
 * no-modulo-bias
 *
 * 25 CFR 547.14(f)(2), (f)(4) and GLI-19 v4.0 §5.2.3(a): scaling RNG output into
 * a range is unbiased. `bits % n` isn't, unless n divides the range, and neither
 * is `Math.floor(bits * n / 2 ** 32)`. Both are flagged when the bits come
 * straight from getRandomValues or randomBytes, or from a const set from them in
 * the same function.
 *
 * A proxy. Bits passed through a function or a let get past it, and on 64-bit
 * inputs it's stricter than 547's bar.
 */
import { ASTUtils } from '@typescript-eslint/utils';
import type { TSESTree } from '@typescript-eslint/types';

import { isGlobalNamed, memberName } from '../ast.js';
import { createRule } from '../create-rule.js';

export type Options = [Record<string, never>];

export type MessageIds = 'moduloBias' | 'floorBias';

const RANDOM_CALLS = new Set(['getRandomValues', 'randomBytes']);
// Node spells these both ways. readUint32BE is an alias of readUInt32BE.
const BUFFER_READ = /^read(UInt|Uint|BigUInt64|BigUint64)/;
const ARITHMETIC = new Set(['+', '-', '*', '/', '**', '|', '&', '^', '<<', '>>', '>>>']);
// A const chain longer than this is followed no further. Mine, not a source's.
const MAX_CONST_HOPS = 8;

/** Peels off `as`, `!`, `satisfies` and `?.`, which don't change the value. */
function unwrap(node: TSESTree.Node): TSESTree.Node {
  let current = node;
  while (
    current.type === 'TSAsExpression' ||
    current.type === 'TSNonNullExpression' ||
    current.type === 'TSSatisfiesExpression' ||
    current.type === 'TSTypeAssertion' ||
    current.type === 'ChainExpression'
  ) {
    current = current.expression;
  }
  return current;
}

/** `getRandomValues(...)`, `randomBytes(...)`, or either as a method. */
function isRandomCall(node: TSESTree.Node): boolean {
  const call = unwrap(node);
  if (call.type !== 'CallExpression') {
    return false;
  }
  const callee = unwrap(call.callee);
  if (callee.type === 'Identifier') {
    return RANDOM_CALLS.has(callee.name);
  }
  return callee.type === 'MemberExpression' && RANDOM_CALLS.has(memberName(callee) ?? '');
}

function containsMultiply(node: TSESTree.Node): boolean {
  const current = unwrap(node);
  if (current.type !== 'BinaryExpression') {
    return false;
  }
  return current.operator === '*' || containsMultiply(current.left) || containsMultiply(current.right);
}

export const noModuloBias = createRule<Options, MessageIds>({
  name: 'no-modulo-bias',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Flag % and multiply-and-floor on random bits, which bias the result (25 CFR 547.14(f), GLI-19 §5.2.3(a)). Gaming layer only.',
    },
    messages: {
      moduloBias:
        '% on random bits is biased unless n divides the range. Use crypto.randomInt, which Node documents as avoiding modulo bias.',
      floorBias:
        'Math.floor(bits * n) on random bits is biased unless n divides the range. Use crypto.randomInt, which Node documents as avoiding modulo bias.',
    },
    schema: [],
  },
  defaultOptions: [{}],
  create(context) {
    const sourceCode = context.sourceCode;

    /** The declarator of a const in the same function as `id`, or null. */
    function sameFunctionConst(id: TSESTree.Identifier): TSESTree.VariableDeclarator | null {
      const here = sourceCode.getScope(id);
      const variable = ASTUtils.findVariable(here, id);
      const def = variable?.defs.length === 1 ? variable.defs[0] : undefined;
      if (variable === null || def === undefined) {
        return null;
      }
      const declarator = def.node;
      const declaration = def.parent;
      if (declarator.type !== 'VariableDeclarator' || declaration?.type !== 'VariableDeclaration') {
        return null;
      }
      if (declaration.kind !== 'const' || declarator.init === null) {
        return null;
      }
      return variable.scope.variableScope === here.variableScope ? declarator : null;
    }

    /** RNG output itself: a call, or a const holding one. */
    function isRandomOutput(node: TSESTree.Node, hops: number): boolean {
      const current = unwrap(node);
      if (isRandomCall(current)) {
        return true;
      }
      if (current.type !== 'Identifier' || hops >= MAX_CONST_HOPS) {
        return false;
      }
      const declarator = sameFunctionConst(current);
      return (
        declarator?.id.type === 'Identifier' &&
        declarator.init !== null &&
        isRandomOutput(declarator.init, hops + 1)
      );
    }

    /** A number read from RNG output: `out[i]`, `out.readUInt32BE(0)`, or a const holding one. */
    function isRandomNumber(node: TSESTree.Node, hops: number): boolean {
      const current = unwrap(node);
      if (current.type === 'MemberExpression') {
        return current.computed && isRandomOutput(current.object, hops);
      }
      if (current.type === 'CallExpression') {
        const callee = unwrap(current.callee);
        return (
          callee.type === 'MemberExpression' &&
          BUFFER_READ.test(memberName(callee) ?? '') &&
          isRandomOutput(callee.object, hops)
        );
      }
      if (current.type !== 'Identifier' || hops >= MAX_CONST_HOPS) {
        return false;
      }
      const declarator = sameFunctionConst(current);
      if (declarator === null || declarator.init === null) {
        return false;
      }
      // `const [bits] = getRandomValues(...)` reads an element, same as `out[0]`.
      if (declarator.id.type === 'ArrayPattern') {
        const name = current.name;
        const direct = declarator.id.elements.some((el) => el?.type === 'Identifier' && el.name === name);
        return direct && isRandomOutput(declarator.init, hops + 1);
      }
      return isRandomNumber(declarator.init, hops + 1);
    }

    /** True when some operand of this arithmetic is a random number. */
    function involvesRandom(node: TSESTree.Node): boolean {
      const current = unwrap(node);
      if (current.type === 'BinaryExpression' && ARITHMETIC.has(current.operator)) {
        return involvesRandom(current.left) || involvesRandom(current.right);
      }
      return isRandomNumber(current, 0);
    }

    return {
      BinaryExpression(node): void {
        if (node.operator === '%' && involvesRandom(node.left)) {
          context.report({ node, messageId: 'moduloBias' });
        }
      },
      CallExpression(node): void {
        const callee = unwrap(node.callee);
        const [arg] = node.arguments;
        if (
          callee.type !== 'MemberExpression' ||
          !isGlobalNamed(sourceCode, callee.object, 'Math') ||
          memberName(callee) !== 'floor' ||
          arg === undefined
        ) {
          return;
        }
        if (containsMultiply(arg) && involvesRandom(arg)) {
          context.report({ node, messageId: 'floorBias' });
        }
      },
    };
  },
});
