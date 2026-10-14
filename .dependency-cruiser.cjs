/**
 * Package boundaries for the workspace.
 *
 * The published packages must never import the private harness. Anyone who
 * installed them would get a dependency that was never published, and pnpm
 * won't notice, because inside the workspace it resolves fine.
 */
module.exports = {
  forbidden: [
    {
      name: 'public-no-import-private',
      severity: 'error',
      comment:
        'A published package imported from the private harness package. ' +
        'Consumers would get a broken dependency. Move the shared code into a public package.',
      from: {
        path: '^packages/eslint-(plugin|config)-mission-adjacent/',
      },
      to: {
        path: '^packages/harness/',
      },
    },
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Import cycle. Move whatever both sides need into a third module.',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
  },
};
