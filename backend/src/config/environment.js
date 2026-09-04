import 'dotenv/config';

const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET || '';
if (isProduction && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET doit contenir au moins 32 caracteres en production');
}
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL est obligatoire');
}

export const environment = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  jwtSecret: jwtSecret || 'development-only-secret-change-me',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  company: {
    whatsapp: process.env.COMPANY_WHATSAPP || '',
    email: process.env.COMPANY_EMAIL || ''
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASSWORD || '',
    from: process.env.SMTP_FROM || process.env.COMPANY_EMAIL || ''
  }
};





