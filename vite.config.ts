import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleApiRequest } from './server/apiRouter.ts';

function novamindBackendPlugin(): Plugin {
  return {
    name: 'novamind-backend-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api')) {
          next();
          return;
        }
        handleApiRequest(req, res)
          .then((handled) => {
            if (!handled) next();
          })
          .catch(next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api')) {
          next();
          return;
        }
        handleApiRequest(req, res)
          .then((handled) => {
            if (!handled) next();
          })
          .catch(next);
      });
    },
  };
}

export default defineConfig({
  plugins: [novamindBackendPlugin(), react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'three-core': ['three'],
          'gsap-vendor': ['gsap'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
