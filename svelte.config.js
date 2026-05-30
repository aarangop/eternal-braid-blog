import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  // Skip CSS preprocessing in test environments (PostCSS fails in jsdom)
  preprocess: process.env.VITEST ? [] : [vitePreprocess()],
  kit: {
    adapter: adapter()
  }
};

export default config;
