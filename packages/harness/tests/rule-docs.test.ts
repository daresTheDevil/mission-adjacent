import { describe, expect, it } from 'vitest';

import { docExamples } from '../src/rule-docs.js';

const page = `# some-rule

Words.

<!-- check-setup
declare function open(path: string): Disposable;
-->

## TypeScript

<table>
<tr><th>Fails</th><th>Passes</th></tr>
<tr>
<td>

\`\`\`ts
open('a');
\`\`\`

\`\`\`ts
open('b');
\`\`\`

</td>
<td>

\`\`\`ts
using f = open('a');
\`\`\`

</td>
</tr>
</table>

Prose after.

## Options

\`\`\`ts
not an example
\`\`\`
`;

describe('docExamples', () => {
  it('reads the setup and every block in the Fails and Passes columns, and nothing after', () => {
    expect(docExamples(page)).toEqual({
      setup: 'declare function open(path: string): Disposable;\n',
      fails: ["open('a');\n", "open('b');\n"],
      passes: ["using f = open('a');\n"],
    });
  });

  it('gives empty lists for a page with no examples', () => {
    expect(docExamples('# metric\n\n## Options\n')).toEqual({ setup: '', fails: [], passes: [] });
  });

  it('throws on a column with no code in it', () => {
    const empty = '<tr><th>Fails</th><th>Passes</th></tr>\n<tr>\n<td>\n\nNothing.\n\n</td>\n<td>\n\n</td>\n</tr>\n';
    expect(() => docExamples(empty)).toThrow(/Fails has no ts block/);
  });
});
