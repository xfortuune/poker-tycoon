import { defineConfig } from 'vitest/config';

// Simulación de balance: npm run balance (escribe balance-report.md)
export default defineConfig({
  test: {
    include: ['scripts/**/*.bal.ts'],
    testTimeout: 600_000,
  },
});
