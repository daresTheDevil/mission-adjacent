import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type DefaultTheme } from 'vitepress';

const repo = 'https://github.com/daresTheDevil/mission-adjacent';
const docsDir = join(dirname(fileURLToPath(import.meta.url)), '..');

function heading(file: string): string {
  const line = readFileSync(join(docsDir, file), 'utf8')
    .split('\n')
    .find((l) => l.startsWith('# '));
  if (line === undefined) throw new Error(`${file} has no # heading`);
  return line.slice(2);
}

// Every page in a folder, so a new ADR or research note shows up without
// touching this file.
function pagesIn(folder: string): DefaultTheme.SidebarItem[] {
  return readdirSync(join(docsDir, folder))
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
    .map((f) => ({ text: heading(`${folder}/${f}`), link: `/${folder}/${f.slice(0, -3)}` }));
}

export default defineConfig({
  title: 'mission-adjacent',
  description: 'Lint configs built from safety and security standards, and questions to ask software vendors.',
  base: '/mission-adjacent/',
  cleanUrls: true,
  // GitHub shows a folder's README.md as its page. The site needs index.md.
  rewrites: { 'adr/README.md': 'adr/index.md' },
  markdown: {
    // A few pages link to source files outside docs/. Those aren't on the
    // site, so the links go to GitHub instead.
    config(md) {
      const render = md.renderer.rules.link_open
        ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
      md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
        const token = tokens[idx];
        const href = token?.attrGet('href');
        if (token !== undefined && href?.startsWith('../') === true) {
          const target = posix.normalize(posix.join('docs', posix.dirname(env.relativePath), href));
          if (!target.startsWith('docs/')) token.attrSet('href', `${repo}/blob/main/${target}`);
        }
        return render(tokens, idx, options, env, self);
      };
    },
  },
  themeConfig: {
    search: { provider: 'local' },
    outline: { level: [2, 3] },
    socialLinks: [{ icon: 'github', link: repo }],
    footer: {
      message: 'Not certified for safety-critical use. MIT licensed.',
    },
    sidebar: [
      {
        text: 'Start here',
        items: [
          { text: 'Home', link: '/' },
          { text: heading('vendor-questions.md'), link: '/vendor-questions' },
          { text: heading('adopting.md'), link: '/adopting' },
        ],
      },
      {
        text: 'How it works',
        items: [
          { text: heading('design.md'), link: '/design' },
          { text: heading('applicability.md'), link: '/applicability' },
        ],
      },
      { text: 'Examples', collapsed: false, items: pagesIn('examples') },
      { text: 'Decisions', link: '/adr/', collapsed: true, items: pagesIn('adr') },
      { text: 'Research', collapsed: true, items: pagesIn('research') },
    ],
  },
});
