import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative paths, so the same build works on GitHub Pages, Vercel or any folder.
export default defineConfig({ base: './', plugins: [react()] });
