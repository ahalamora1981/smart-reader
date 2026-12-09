import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { llmProxy } from './server/llmProxy';
import { pdfAssets } from './server/pdfAssets';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), llmProxy(env), pdfAssets()],
    server: { port: 5183, host: '127.0.0.1' },
    preview: { port: 5184 },
  };
});
