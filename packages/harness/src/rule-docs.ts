/**
 * Reads the examples out of a plugin rule's doc page: the ts blocks in the
 * Fails and Passes columns of its side-by-side table, and a hidden `<!-- check-setup ... -->` block
 * of declarations the snippets need but a reader doesn't.
 */

export interface DocExamples {
  readonly setup: string;
  readonly fails: readonly string[];
  readonly passes: readonly string[];
}

const HEADER = '<tr><th>Fails</th><th>Passes</th></tr>';

function tsBlocks(text: string): string[] {
  return [...text.matchAll(/^```ts\n([\s\S]*?)^```$/gm)].map((match) => match[1] ?? '');
}

/** The two cells after the Fails/Passes header, or none when the page has no examples. */
function cells(markdown: string): [string, string] | undefined {
  const start = markdown.indexOf(HEADER);
  if (start === -1) {
    return undefined;
  }
  const row = /<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>/.exec(markdown.slice(start));
  if (row === null) {
    throw new Error('the Fails/Passes table has no row with two cells');
  }
  return [row[1] ?? '', row[2] ?? ''];
}

function blocksIn(cell: string, name: 'Fails' | 'Passes'): string[] {
  const blocks = tsBlocks(cell);
  if (blocks.length === 0) {
    throw new Error(`${name} has no ts block`);
  }
  return blocks;
}

export function docExamples(markdown: string): DocExamples {
  const setup = /^<!-- check-setup\n([\s\S]*?)^-->$/m.exec(markdown)?.[1] ?? '';
  const columns = cells(markdown);
  if (columns === undefined) {
    return { setup, fails: [], passes: [] };
  }
  return { setup, fails: blocksIn(columns[0], 'Fails'), passes: blocksIn(columns[1], 'Passes') };
}
