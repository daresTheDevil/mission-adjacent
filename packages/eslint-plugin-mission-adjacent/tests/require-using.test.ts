import path from 'node:path';

import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { requireUsing } from '../src/rules/require-using.js';
import { reportsFor, typedRuleTester } from './typed/harness.js';

const DECLS = `
interface Handle extends Disposable { read(): string }
interface Conn extends AsyncDisposable { query(sql: string): Promise<number> }
declare function open(path: string): Handle;
declare function maybeOpen(path: string): Handle | undefined;
declare function connect(): Promise<Conn>;
declare function keep(h: Handle): void;
declare const registry: { current: Handle | null };
`;

typedRuleTester().run('require-using', requireUsing, {
  valid: [
    `${DECLS} export function f(): string { using h = open('a'); return h.read(); }`,
    `${DECLS} export async function f(): Promise<number> { await using c = await connect(); return await c.query('select 1'); }`,
    // Returned: the caller owns it now.
    `${DECLS} export function f(): Handle { const h = open('a'); return h; }`,
    `${DECLS} export function f(): void { const h = open('a'); keep(h); }`,
    `${DECLS} export function f(): void { const h = open('a'); registry.current = h; }`,
    `${DECLS} export function f(): { h: Handle } { const h = open('a'); return { h }; }`,
    `${DECLS} export function f(): Handle[] { const h = open('a'); return [h]; }`,
    // Captured by a closure that outlives this call.
    `${DECLS} export function f(): () => string { const h = open('a'); return () => h.read(); }`,
    // `any` and `never` are assignable to everything. They prove nothing.
    `${DECLS} declare function loose(): any; export function f(): void { const h = loose(); h.read(); }`,
    `${DECLS} declare function fail(): never; export function f(): void { const h = fail(); void h; }`,
    // Has a close() but no Symbol.dispose. Not disposable.
    `${DECLS} declare function sock(): { close(): void }; export function f(): void { const s = sock(); s.close(); }`,
    // Released by hand. Old-fashioned, still released.
    `${DECLS} export function f(): string { const h = open('a'); try { return h.read(); } finally { h[Symbol.dispose](); } }`,
    // Module level lives as long as the process.
    `${DECLS} const shared = open('a'); export function f(): string { return shared.read(); }`,
    // Not disposable.
    `${DECLS} export function f(): number { const n = 'abc'.length; return n; }`,
    // Borrowed, not created here. Whoever made it releases it.
    `${DECLS} export function f(): string { const h = registry.current; return h?.read() ?? ''; }`,
    `${DECLS} export class Reader { h = open('a'); read(): string { const h = this.h; return h.read(); } }`,
    // Handed on through a cast, a non-null assertion, a ternary or ??.
    `${DECLS} export function f(): Handle { const h = open('a'); return h as Handle; }`,
    `${DECLS} export function f(): Handle { const h = maybeOpen('a'); return h!; }`,
    `${DECLS} export function f(ok: boolean, other: Handle): Handle { const h = open('a'); return ok ? h : other; }`,
    `${DECLS} export function f(other: Handle): Handle { const h = maybeOpen('a'); return h ?? other; }`,
    `${DECLS} export async function f(): Promise<Conn> { const c = connect(); return await c; }`,
    {
      code: `${DECLS} export function f(): string { const h = open('a'); return h.read(); }`,
      options: [{ ignore: ['Handle'] }],
    },
  ],
  invalid: [
    {
      code: `${DECLS} export function f(): string { const h = open('a'); return h.read(); }`,
      errors: [{ messageId: 'notReleased', data: { name: 'h' } }],
    },
    {
      code: `${DECLS} export async function f(): Promise<number> { const c = await connect(); return await c.query('select 1'); }`,
      errors: [{ messageId: 'notReleased', data: { name: 'c' } }],
    },
    // Possibly undefined is still possibly a leak.
    {
      code: `${DECLS} export function f(): string { const h = maybeOpen('a'); return h?.read() ?? ''; }`,
      errors: [{ messageId: 'notReleased', data: { name: 'h' } }],
    },
    // Disposable by shape, with no Disposable in its declared type.
    {
      code: `export function f(): void { const r = { [Symbol.dispose](): void {} }; void r; }`,
      errors: [{ messageId: 'notReleased', data: { name: 'r' } }],
    },
    // Closed in a finally. Works, until someone adds a path that skips it.
    {
      code: `${DECLS} declare function db(): Handle & { close(): void }; export function f(): string { const h = db(); try { return h.read(); } finally { h.close(); } }`,
      errors: [{ messageId: 'releasedByHand', data: { name: 'h' } }],
    },
    // Calling a method on it is using it, not handing it on.
    {
      code: `${DECLS} export function f(): void { let h = open('a'); h.read(); }`,
      errors: [{ messageId: 'notReleased', data: { name: 'h' } }],
    },
  ],
});

describe('require-using without esnext.disposable', () => {
  it('reports nothing, because there is no Disposable to check against', () => {
    const code = `export function f(): void { const r = { [Symbol.dispose](): void {} }; void r; }`;
    expect(reportsFor('require-using', requireUsing, code)).toHaveLength(1);
    expect(reportsFor('require-using', requireUsing, code, 'no-disposable')).toHaveLength(0);
  });
});

describe('require-using with Node types', () => {
  const report = (code: string, options?: unknown): number =>
    reportsFor('require-using', requireUsing, code, 'node', options).length;

  it("leaves Node's event-loop handles alone by default", () => {
    const code = `
      import http from 'node:http';
      import { spawn } from 'node:child_process';
      import { createReadStream, createWriteStream } from 'node:fs';
      import net from 'node:net';
      declare const app: http.RequestListener;
      export function serve(): void { const server = http.createServer(app); server.listen(3000); }
      export function tick(work: () => void): void { const t = setTimeout(work, 100); t.unref(); }
      export function run(): void { const p = spawn('ls'); p.on('exit', () => undefined); }
      export function pipe(out: NodeJS.WritableStream): void { const s = createReadStream('a'); s.pipe(out); }
      export function dial(): void { const sock = net.connect(80); sock.write('x'); }
      export function save(): void { const out = createWriteStream('a'); out.write('x'); out.end(); }`;
    expect(report(code)).toBe(0);
  });

  it('still flags a file handle, which is the leak this is for', () => {
    const code = `
      import { open } from 'node:fs/promises';
      export async function head(): Promise<void> { const fh = await open('a'); await fh.read(); }`;
    expect(report(code)).toBe(1);
  });

  it('still flags a type of your own that shares a name with a Node handle', () => {
    const code = `
      class Server implements Disposable { [Symbol.dispose](): void {} }
      export function f(): void { const s = new Server(); void s; }`;
    expect(report(code)).toBe(1);
  });

  it('adds ignore names to the Node handles instead of replacing them', () => {
    const code = `
      import { open } from 'node:fs/promises';
      export async function f(): Promise<void> {
        const t = setTimeout(() => undefined, 100);
        t.unref();
        const fh = await open('a');
        await fh.read();
      }`;
    expect(report(code, { ignore: ['FileHandle'] })).toBe(0);
  });
});

describe('require-using invariants', () => {
  function body(count: number, keyword: string): string {
    const lines = Array.from(
      { length: count },
      (_, i) => `${keyword} h${i} = open('${i}'); h${i}.read();`,
    );
    return `${DECLS}\nexport function go(): void {\n${lines.join('\n')}\n}`;
  }

  test.prop([fc.integer({ min: 0, max: 10 })], { numRuns: 25 })(
    'reports every const that holds a disposable and goes nowhere',
    (count) => {
      expect(reportsFor('require-using', requireUsing, body(count, 'const'))).toHaveLength(count);
    },
  );

  test.prop([fc.integer({ min: 0, max: 10 })], { numRuns: 25 })(
    'never reports a using declaration',
    (count) => {
      expect(reportsFor('require-using', requireUsing, body(count, 'using'))).toHaveLength(0);
    },
  );
});

describe('require-using in JSX', () => {
  const filename = path.join(import.meta.dirname, 'typed/jsx/file.tsx');

  typedRuleTester().run('require-using', requireUsing, {
    valid: [
      // A prop hands it to the component, which owns it now.
      {
        code: `${DECLS} declare function Viewer(props: { h: Handle }): null; export function f(): unknown { const h = open('a'); return <Viewer h={h} />; }`,
        filename,
      },
    ],
    invalid: [
      // Rendering it as a child is reading it, not handing it on.
      {
        code: `${DECLS} export function f(): unknown { const h = open('a'); return <p>{h.read()}</p>; }`,
        filename,
        errors: [{ messageId: 'notReleased', data: { name: 'h' } }],
      },
    ],
  });
});

describe('require-using at module level', () => {
  // Blocks, a namespace and a static block at the top of a file are still
  // module level. Nothing between them and Program is a function.
  const cases = [
    `for (const p of ['a']) { const h = open(p); h.read(); }`,
    `for (const p of ['a']) { const c = await connect(); console.log(await c.query(p)); }`,
    `if (registry.current === null) { const h = open('a'); h.read(); }`,
    `{ const h = open('a'); h.read(); }`,
    `switch (registry.current) { case null: { const h = open('a'); h.read(); } }`,
    `namespace N { const h = open('a'); h.read(); }`,
    `class C { static { const h = open('a'); h.read(); } }`,
  ];
  const lint = (code: string): unknown[] =>
    reportsFor('require-using', requireUsing, `${DECLS} export {};\n${code}`);

  it.each(cases)('does not crash on %s', (code) => {
    expect(() => lint(code)).not.toThrow();
  });

  it.each(cases)('leaves %s alone', (code) => {
    expect(lint(code)).toHaveLength(0);
  });

  it.each([
    `{ function f(): void { const h = open('a'); h.read(); } f(); }`,
    `class C { static { const f = (): void => { const h = open('a'); h.read(); }; f(); } }`,
    `function f(): void { class C { static { const h = open('a'); h.read(); } } void C; }`,
    `namespace N { export function f(): void { const h = open('a'); h.read(); } }`,
  ])('still reports a function inside %s', (code) => {
    expect(lint(code)).toHaveLength(1);
  });
});
