import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import path from 'path';

export default defineConfig({
  plugins: [
    sveltekit(),
    // svelteTesting: adds browser resolve condition (client Svelte) + auto-cleanup setup
    svelteTesting()
  ],
  resolve: {
    alias: {
      $routes: path.resolve('./src/routes')
    }
  },
  test: {
    include: ['tests/integration/**/*.test.ts'],
    environmentMatchGlobs: [
      ['tests/integration/components/**', 'jsdom'],
      ['tests/integration/**', 'node']
    ],
    // Disable CSS processing (Svelte <style> blocks not needed for logic tests)
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'tests/', '.svelte-kit/', 'build/']
    }
  }
});
