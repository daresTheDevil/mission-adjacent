import { RuleTester } from '@typescript-eslint/rule-tester';
import { cyclomaticComplexity } from '../src/rules/cyclomatic-complexity.js';

/**
 * The fixtures in complexity.ts are plain top-level functions. This is the
 * shape real code takes: a typed class method with nested control flow.
 *
 * The method scores 18. That passes at the JSF AV default of 20 and fails at 15
 * and at McCabe's 10.
 */
const NESTED_METHOD = `
class Service {
  private cache = new Map<string, number>();
  merge(records: Array<{ a?: number; b?: string; tags?: string[] }>, mode: string): number {
    let total = 0;
    for (const r of records) {
      if (r.a && r.a > 0) {
        if (mode === 'strict') {
          for (const t of r.tags ?? []) {
            if (t === 'x') {
              total += r.a > 10 ? 2 : 1;
            } else if (t === 'y') {
              let d = r.a;
              while (d > 0) { total += d % 2 === 0 ? 1 : 3; d -= 1; }
            } else {
              switch (t) {
                case 'p': total += 1; break;
                case 'q': total += 2; break;
                default: total += 0;
              }
            }
          }
        } else if (mode === 'loose' || mode === 'lenient') {
          total += r.a > 5 && r.b ? 5 : 1;
        }
      }
    }
    return total;
  }
}
`;

const FLAT_CLASS = `
class Dto {
  constructor(private raw: Record<string, unknown>) {}
  get id(): string { return String(this.raw.id ?? ''); }
  get name(): string { return String(this.raw.name ?? ''); }
  toJSON() { return { id: this.id, name: this.name }; }
}
`;

const ruleTester = new RuleTester();
ruleTester.run('cyclomatic-complexity realworld shapes', cyclomaticComplexity, {
  valid: [
    // A class of trivial methods stays clean.
    { code: FLAT_CLASS, options: [{ max: 20 }] },
    // The nested method scores 18, under the default of 20.
    { code: NESTED_METHOD, options: [{ max: 20 }] },
  ],
  invalid: [
    // Fails at 15.
    {
      code: NESTED_METHOD,
      options: [{ max: 15 }],
      errors: [{ messageId: 'tooComplex' }],
    },
    // And at McCabe's 10.
    {
      code: NESTED_METHOD,
      options: [{ max: 10 }],
      errors: [{ messageId: 'tooComplex' }],
    },
  ],
});
