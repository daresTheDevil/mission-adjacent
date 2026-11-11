/**
 * Reads the examples out of a plugin rule's doc page: the ts blocks under
 * `### Fails` and `### Passes`, and a hidden `<!-- check-setup ... -->` block
 * of declarations the snippets need but a reader doesn't.
 */

export interface DocExamples {
  readonly setup: string;
  readonly fails: readonly string[];
  readonly passes: readonly string[];
}

/** The text from a heading line to the next heading of any level. */
function section(markdown: string, heading: string): string | undefined {
  const start = markdown.search(new RegExp(`^${heading}$`, 'm'));
  if (start === -1) {
    return undefined;
  }
  const body = markdown.slice(start + heading.length);
  const next = body.search(/^#{1,6} /m);
  return next === -1 ? body : body.slice(0, next);
}

function tsBlocks(text: string): string[] {
  return [...text.matchAll(/^```ts\n([\s\S]*?)^```$/gm)].map((match) => match[1] ?? '');
}

function blocksUnder(markdown: string, name: 'Fails' | 'Passes'): string[] {
  const text = section(markdown, `### ${name}`);
  if (text === undefined) {
    return [];
  }
  const blocks = tsBlocks(text);
  if (blocks.length === 0) {
    throw new Error(`${name} has no ts block`);
  }
  return blocks;
}

export function docExamples(markdown: string): DocExamples {
  const setup = /^<!-- check-setup\n([\s\S]*?)^-->$/m.exec(markdown)?.[1] ?? '';
  return { setup, fails: blocksUnder(markdown, 'Fails'), passes: blocksUnder(markdown, 'Passes') };
}
