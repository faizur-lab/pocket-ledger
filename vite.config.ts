import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Must match the GitHub repo name, because GitHub Pages serves the site from /<repo-name>/
export default defineConfig({
  base: '/pocket-ledger/',
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true },
});
