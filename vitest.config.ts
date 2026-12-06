import { defineConfig } from 'vitest/config';

// Unit tests of the framework's pure modules. They never use the network: the setup file replaces
// fetch with a stub that fails and counts, and the global teardown fails the run if the count is not zero.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/unit/support/network-guard-setup.ts'],
    globalSetup: ['tests/unit/support/network-guard-total.ts'],
  },
});
