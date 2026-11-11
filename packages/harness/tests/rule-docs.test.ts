import { describe, expect, it } from 'vitest';

import { docExamples } from '../src/rule-docs.js';

const page = `# some-rule

Words.

<!-- check-setup
declare function open(path: string): Disposable;
-->

## TypeScript

### Fails

\`\`\`ts
open('a');
\`\`\`

Prose between.

\`\`\`ts
open('b');
\`\`\`

### Passes

\`\`\`ts
using f = open('a');
\`\`\`

## Options

\`\`\`ts
not an example
\`\`\`
`;

describe('docExamples', () => {
  it('reads the setup and every block under Fails and Passes, and nothing after', () => {
    expect(docExamples(page)).toEqual({
      setup: 'declare function open(path: string): Disposable;\n',
      fails: ["open('a');\n", "open('b');\n"],
      passes: ["using f = open('a');\n"],
    });
  });

  it('gives empty lists for a page with no examples', () => {
    expect(docExamples('# metric\n\n## Options\n')).toEqual({ setup: '', fails: [], passes: [] });
  });

  it('throws on a Fails heading with no code under it', () => {
    expect(() => docExamples('# r\n\n### Fails\n\nNothing.\n\n### Passes\n')).toThrow(/Fails has no ts block/);
  });
});
