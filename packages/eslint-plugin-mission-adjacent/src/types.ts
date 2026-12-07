/**
 * Every question the typed rules ask the TypeScript checker goes through here,
 * and no rule imports `typescript` itself. TypeScript 7.0 has no checker API.
 * One is planned for 7.1, and this is the one file to port when it lands.
 *
 * Uses `resolveName` and `isTypeAssignableTo`. Both became public in TypeScript
 * 5.4, which is why the peer range starts there.
 */
import { ESLintUtils } from '@typescript-eslint/utils';
import type { TSESLint, TSESTree } from '@typescript-eslint/utils';
import ts from 'typescript';

/** The names a type goes by, and for a union, the names of each member. */
export interface TypeNames {
  readonly names: readonly string[];
  readonly memberNames: readonly (readonly string[])[] | null;
}

export interface TypeQueries {
  /**
   * What a call hands back. Both the resolved return type and the declared one,
   * because `repo?.save()` resolves to `Result | undefined` and that union has
   * lost the alias name. An awaited call gives the awaited type.
   */
  producedTypeNames(expression: TSESTree.Expression): TypeNames[];
  /**
   * True if any non-null member of its type is assignable to the global
   * `Disposable` or `AsyncDisposable`. False when the lib doesn't declare them.
   */
  isDisposable(expression: TSESTree.Expression, skip: (name: OwnedName) => boolean): boolean;
}

/** A name a type or one of its bases goes by, and whether `@types/node` declared it. */
export interface OwnedName {
  readonly name: string;
  readonly fromNode: boolean;
}

function namesOf(type: ts.Type): string[] {
  return [type.aliasSymbol?.getName(), type.getSymbol()?.getName()].filter(
    (name) => name !== undefined,
  );
}

const NODE_TYPES = '/node_modules/@types/node/';

function declaredByNode(symbol: ts.Symbol | undefined): boolean {
  return (
    symbol?.declarations?.some((declaration) =>
      declaration.getSourceFile().fileName.includes(NODE_TYPES),
    ) ?? false
  );
}

/** Its own names plus those of every class or interface it extends. */
function namesWithBases(checker: ts.TypeChecker, type: ts.Type): OwnedName[] {
  const names: OwnedName[] = [];
  const seen = new Set<ts.Type>();
  const pending = [type];
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    if (seen.has(next)) {
      continue;
    }
    seen.add(next);
    for (const symbol of [next.aliasSymbol, next.getSymbol()]) {
      if (symbol !== undefined) {
        names.push({ name: symbol.getName(), fromNode: declaredByNode(symbol) });
      }
    }
    // A generic like `Foo<T>` is a reference. Its target is the class or interface.
    const target = (next as ts.TypeReference).target ?? next;
    if (target.isClassOrInterface()) {
      pending.push(...(checker.getBaseTypes(target) ?? []));
    }
  }
  return names;
}

const NOTHING = ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void;

function typeNames(type: ts.Type): TypeNames {
  return {
    names: namesOf(type),
    // `Result | undefined` flattens to `Ok | Err | undefined`. The undefined
    // member has no name and says nothing about the rest.
    memberNames: type.isUnion()
      ? type.types.filter((member) => (member.flags & NOTHING) === 0).map(namesOf)
      : null,
  };
}

// `any` and `never` are assignable to everything, and `unknown` says nothing.
// None of them is evidence that a value is disposable.
const NOT_EVIDENCE = ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.Never;

export function typeQueries<MessageIds extends string, Options extends readonly unknown[]>(
  context: Readonly<TSESLint.RuleContext<MessageIds, Options>>,
): TypeQueries {
  const services = ESLintUtils.getParserServices(context);
  const checker = services.program.getTypeChecker();

  function produced(expression: TSESTree.Expression): ts.Type[] {
    if (expression.type === 'AwaitExpression') {
      const argument =
        expression.argument.type === 'ChainExpression'
          ? expression.argument.expression
          : expression.argument;
      return produced(argument).map((promised) => checker.getAwaitedType(promised) ?? promised);
    }
    if (expression.type !== 'CallExpression' && expression.type !== 'NewExpression') {
      return [services.getTypeAtLocation(expression)];
    }
    const signature = checker.getResolvedSignature(services.esTreeNodeToTSNodeMap.get(expression));
    if (signature === undefined) {
      return [services.getTypeAtLocation(expression)];
    }
    const types = [signature.getReturnType()];
    const declaration = signature.getDeclaration() as ts.SignatureDeclaration | undefined;
    const declared = declaration === undefined ? undefined : checker.getSignatureFromDeclaration(declaration);
    if (declared !== undefined) {
      types.push(declared.getReturnType());
    }
    return types;
  }

  let disposableTypes: ts.Type[] | undefined;
  function globalDisposables(): ts.Type[] {
    disposableTypes ??= ['Disposable', 'AsyncDisposable']
      .map((name) => checker.resolveName(name, undefined, ts.SymbolFlags.Type, false))
      .filter((symbol) => symbol !== undefined)
      .map((symbol) => checker.getDeclaredTypeOfSymbol(symbol));
    return disposableTypes;
  }

  return {
    producedTypeNames(expression) {
      return produced(expression).map(typeNames);
    },

    isDisposable(expression, skip) {
      const targets = globalDisposables();
      if (targets.length === 0) {
        return false;
      }
      const present = checker.getNonNullableType(services.getTypeAtLocation(expression));
      const members = present.isUnion() ? present.types : [present];
      return members.some(
        (member) =>
          (member.flags & NOT_EVIDENCE) === 0 &&
          !namesWithBases(checker, member).some(skip) &&
          targets.some((target) => checker.isTypeAssignableTo(member, target)),
      );
    },
  };
}
