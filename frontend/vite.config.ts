import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Keep nested HRMS links and password-reset query strings on the HRMS entry.
function hrmsRoutes(server) {
  server.middlewares.use((req, res, next) => {
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.pathname === '/hrms') {
      res.writeHead(302, { Location: '/hrms/' + url.search });
      return res.end();
    }
    if (url.pathname.startsWith('/hrms/') && !url.pathname.split('/').pop().includes('.')) {
      req.url = '/hrms/index.html' + url.search;
    }
    next();
  });
}

export default defineConfig({
  server: {
    port: 5173, strictPort: true,
    proxy: {

      '/api/': { target: 'http://localhost:8085', changeOrigin: true }
    }
  },
  plugins: [react(), { name: 'hrms-routes', configureServer: hrmsRoutes, configurePreviewServer: hrmsRoutes }],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      input: { website: 'index.html', hrms: 'hrms/index.html' },
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three')) return 'three';
          if (
            id.includes('@react-three/fiber') ||
            id.includes('@react-three/drei')
          ) return 'r3f';
        },
      },
    },
  },
});
