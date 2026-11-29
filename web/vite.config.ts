import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode demo` builds a single self-contained HTML file for the hosted client demo.
export default defineConfig(({ mode }) => ({
  base: mode === 'demo' ? './' : '/',
  plugins: mode === 'demo' ? [react(), viteSingleFile()] : [react()],
  server: { port: 5173 },
}));
