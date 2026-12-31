import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  wsPort: parseInt(process.env.WS_PORT ?? '3001', 10),
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:5174')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
}));

export const databaseConfig = registerAs('database', () => ({
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '3306', 10),
  username: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  name: process.env.DB_NAME ?? 'dating_app',
  ssl: process.env.DB_SSL === 'true',
}));

export const redisConfig = registerAs('redis', () => ({
  host: process.env.REDIS_HOST ?? 'localhost',
  port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
}));

export const jwtConfig = registerAs('jwt', () => ({
  appSecret: process.env.JWT_APP_SECRET ?? 'change-me-app-secret-min-32-chars',
  adminSecret: process.env.JWT_ADMIN_SECRET ?? 'change-me-admin-secret-min-32-chars',
  agencySecret: process.env.JWT_AGENCY_SECRET ?? 'change-me-agency-secret-min-32-chars',
  accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '30d',
  cookieDomain: process.env.COOKIE_DOMAIN ?? 'localhost',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
}));

export const integrationsConfig = registerAs('integrations', () => ({
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? '',
  agoraAppId: process.env.AGORA_APP_ID ?? '',
  agoraAppCertificate: process.env.AGORA_APP_CERTIFICATE ?? '',
  agoraWebhookSecret: process.env.AGORA_WEBHOOK_SECRET ?? '',
  fcmProjectId: process.env.FCM_PROJECT_ID ?? '',
}));
