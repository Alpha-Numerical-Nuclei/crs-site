import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://crstraining.co.uk',

  // match existing WordPress URLs (/path/)
  trailingSlash: 'always',

  // /path/index.html → served as /path/
  build: { format: 'directory' },

  integrations: [react()],

  vite: {
    plugins: [tailwindcss()]
  }
});