import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Tells the browser to run and load only what comes with the page. The dev server needs more, so it is left out there.
const contentPolicy = {
  name: 'content-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'",
      },
    },
  ],
};

// Relative paths, so the same build works on GitHub Pages, Vercel or any folder.
export default defineConfig({ base: './', plugins: [react(), contentPolicy] });
