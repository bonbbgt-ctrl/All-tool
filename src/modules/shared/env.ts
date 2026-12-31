import crypto from 'crypto';

export interface ServerEnv {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  appUrl: string;
  defaultLocale: 'vi' | 'en';
  sessionSecret: string;
  sessionSecretConfigured: boolean;
  corsOrigins: string[];
  databaseConfigured: boolean;
  emailConfigured: boolean;
}

const fallbackSessionSecret = crypto.randomBytes(32).toString('hex');

function parseCorsOrigins(raw: string | undefined, appUrl: string): string[] {
  const configured = (raw ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0 && origin !== '*');

  if (configured.length > 0) {
    return Array.from(new Set(configured));
  }
  return [appUrl];
}

export function loadServerEnv(): ServerEnv {
  const rawNodeEnv = process.env.NODE_ENV;
  const nodeEnv =
    rawNodeEnv === 'production' || rawNodeEnv === 'test' ? rawNodeEnv : 'development';

  const parsedPort = Number(process.env.PORT ?? '3000');
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;

  const appUrl = (process.env.APP_URL?.trim() || `http://localhost:${port}`).replace(/\/+$/, '');
  const defaultLocale = process.env.DEFAULT_LOCALE === 'en' ? 'en' : 'vi';
  const rawSessionSecret = process.env.SESSION_SECRET?.trim() ?? '';
  const sessionSecretConfigured = rawSessionSecret.length >= 16;
  const sessionSecret = rawSessionSecret || fallbackSessionSecret;
  const corsOrigins = parseCorsOrigins(process.env.CORS_ORIGINS, appUrl);
  const databaseConfigured = Boolean(process.env.DATABASE_URL?.trim());
  const emailConfigured = Boolean(process.env.SMTP_HOST?.trim() && process.env.MAIL_FROM?.trim());

  return {
    nodeEnv,
    port,
    appUrl,
    defaultLocale,
    sessionSecret,
    sessionSecretConfigured,
    corsOrigins,
    databaseConfigured,
    emailConfigured,
  };
}
