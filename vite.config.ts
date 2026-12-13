import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Ship the actual landing page in index.html. Only the empty initial state
// is rendered at build time, before Vite resolves the font and card URLs.
const prerenderHome: Plugin = {
  name: 'prerender-home',
  apply: 'build',
  transformIndexHtml: {
    order: 'pre',
    async handler(html) {
      const renderer = await createServer({
        configFile: false,
        appType: 'custom',
        cacheDir: '.vite/static',
        esbuild: { jsx: 'automatic' },
        server: { middlewareMode: true, ws: false, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true, include: [] },
      });
      try {
        const { default: App } = await renderer.ssrLoadModule('/src/App.tsx');
        const page = renderToString(createElement(App));
        return html.replace('<div id="root"></div>', `<div id="root">${page}</div>`);
      } finally {
        await renderer.close();
      }
    },
  },
};

export default defineConfig({
  cacheDir: '.vite',
  plugins: [react(), prerenderHome],
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-xlsx': ['xlsx'],
          'vendor-lucide': ['lucide-react'],
        },
      },
    },
  },
});
