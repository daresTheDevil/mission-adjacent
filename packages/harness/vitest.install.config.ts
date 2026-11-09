// The installer tests run pnpm install in scratch repos, so they need the
// network and take a minute. `pnpm test` leaves them out; CI runs them as their
// own step with `pnpm --filter harness test:install`.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['install-tests/**/*.e2e.ts'],
    testTimeout: 240_000,
    hookTimeout: 240_000,
  },
});
