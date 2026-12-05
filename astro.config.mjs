import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

export default defineConfig({
  site: 'https://shubhamtatvamasi.com',
  base: '/lumen-loop',
  output: 'static',
  trailingSlash: 'always',
  integrations: [svelte()],
  devToolbar: { enabled: false },
});
