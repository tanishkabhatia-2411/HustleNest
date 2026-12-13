import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import joobleHandler from './api/jobs/jooble.js';
import himalayasHandler from './api/jobs/himalayas.js';
import searchHandler from './api/jobs/search.js';

const apiRouteHandlers = {
  '/api/jobs/jooble': joobleHandler,
  '/api/jobs/himalayas': himalayasHandler,
  '/api/jobs/search': searchHandler,
};

const createDevApiPlugin = () => ({
  name: 'hustlenest-dev-api-middleware',
  configureServer(server) {
    // Load server-side env variables (.env) into Node process.env for local dev API routes only.
    const env = loadEnv(server.config.mode, process.cwd(), '');
    Object.entries(env).forEach(([key, value]) => {
      if (!key.startsWith('VITE_') && process.env[key] === undefined) {
        process.env[key] = value;
      }
    });

    server.middlewares.use(async (req, res, next) => {
      const requestPath = (req.url || '').split('?')[0];
      const handler = apiRouteHandlers[requestPath];
      if (!handler) {
        return next();
      }
      try {
        await handler(req, res);
      } catch (error) {
        console.error(`Dev API error on ${requestPath}:`, error);
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              success: false,
              error: 'Internal error while handling job search request.',
            })
          );
        }
      }
      return undefined;
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), createDevApiPlugin()],
});
