import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const alias = {
  '@content': fileURLToPath(new URL('./content', import.meta.url)),
  '@': fileURLToPath(new URL('./src', import.meta.url)),
};

// Two projects: plain logic in node, components in jsdom.
export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: { name: 'node', environment: 'node', include: ['tests/**/*.test.ts'] },
      },
      {
        resolve: { alias },
        oxc: { jsx: { runtime: 'automatic' } },
        test: { name: 'ui', environment: 'jsdom', include: ['tests/ui/**/*.test.tsx'], setupFiles: ['tests/ui/setup.ts'] },
      },
    ],
  },
});
