import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const legalRoutes = {
  '/terms-of-service': '/terms-of-service/index.html',
  '/our-packages': '/our-packages/index.html',
  '/privacy-policy': '/privacy-policy/index.html',
  '/pivacy-policy': '/privacy-policy/index.html',
  '/data-deletion': '/data-deletion/index.html',
  '/terms': '/terms/index.html',
  '/data-delition': '/data-delition/index.html',
};

function localLegalPageRoutes() {
  const rewrite = (req, _res, next) => {
    const pathname = req.url?.split('?')[0].replace(/\/$/, '') || '';
    if (legalRoutes[pathname]) {
      const query = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      req.url = `${legalRoutes[pathname]}${query}`;
    }
    next();
  };

  return {
    name: 'local-legal-page-routes',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig({
  plugins: [react(), localLegalPageRoutes()],
});
