import 'dotenv/config';
import cookieParser from 'cookie-parser';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { closeDatabasePool } from './database/client';
import { createApiV1Router } from './src/modules';
import { renderDynamicRobotsTxt, renderDynamicSitemapXml } from './src/modules/seo/service';
import { isHttpsRequest } from './src/modules/shared/cookies';
import { loadServerEnv } from './src/modules/shared/env';
import { logger, requestLogger } from './src/modules/shared/logger';
import { apiErrorHandler, createCorsMiddleware } from './src/modules/shared/middleware';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer(): Promise<void> {
  const env = loadServerEnv();
  const app = express();
  const httpServer = http.createServer(app);

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(requestLogger);

  // Safe HTTP security headers compatible with iframe preview
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (env.nodeEnv === 'production' && isHttpsRequest(req)) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Standalone admin route protection headers & crawler suppression
  // Obscured URL (/thuybgt) is NOT a replacement for server-side authentication/RBAC.
  app.use('/thuybgt', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // Dynamic SEO endpoints wired to public.system_settings & public.blog_posts when DB is configured
  app.get('/robots.txt', async (_req, res, next) => {
    try {
      const result = await renderDynamicRobotsTxt(env.appUrl);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.type('text/plain').send(result.body);
    } catch (err) {
      next(err);
    }
  });

  app.get('/sitemap.xml', async (_req, res, next) => {
    try {
      const result = await renderDynamicSitemapXml(env.appUrl);
      if (!result.enabled) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.status(404).type('text/plain').send('Sitemap is disabled.');
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.type('application/xml').send(result.xml);
    } catch (err) {
      next(err);
    }
  });

  // Explicit CORS policy & versioned modular backend API
  app.use('/api/v1', createCorsMiddleware(env), createApiV1Router());

  // Centralized sanitized API error handler
  app.use(apiErrorHandler);

  if (env.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(__dirname, 'index.html');
        const template = await fs.promises.readFile(templatePath, 'utf-8');
        const html = await vite.transformIndexHtml(url, template);
        res.status(200).setHeader('Content-Type', 'text/html').send(html);
      } catch (error) {
        next(error);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const shutdown = async (signal: string): Promise<void> => {
    logger.info('toolnova_server_shutdown', { signal });
    httpServer.close(async () => {
      await closeDatabasePool();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  if (env.nodeEnv === 'production' && !env.sessionSecretConfigured) {
    logger.warn('production_session_secret_missing', {
      note: 'Set SESSION_SECRET (>=16 chars) in environment before serving multi-instance production traffic.',
    });
  }

  httpServer.listen(env.port, '0.0.0.0', () => {
    logger.info('toolnova_server_started', {
      port: env.port,
      nodeEnv: env.nodeEnv,
      appUrl: env.appUrl,
      databaseConfigured: env.databaseConfigured,
      emailConfigured: env.emailConfigured,
      sessionSecretConfigured: env.sessionSecretConfigured,
      corsOriginsCount: env.corsOrigins.length,
    });
  });
}

startServer().catch((err) => {
  logger.error('toolnova_server_boot_failed', {
    message: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
