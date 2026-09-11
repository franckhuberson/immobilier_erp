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
  publicFrontendUrl: process.env.PUBLIC_FRONTEND_URL || process.env.FRONTEND_URL || 'http://localhost:5173',
  publicApiUrl: process.env.PUBLIC_API_URL || 'http://localhost:4000',
  databaseUrl: process.env.DATABASE_URL || '',
  company: {
    whatsapp: process.env.COMPANY_WHATSAPP || '',
    email: process.env.COMPANY_EMAIL || '',
    phone: process.env.COMPANY_PHONE || '(+225) 0595813391 / 0160817803 / 2723584403',
    website: process.env.COMPANY_WEBSITE || 'www.sigb-ci.com'
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    password: String(process.env.SMTP_PASSWORD || '').replace(/\s/g, ''),
    from: process.env.SMTP_FROM || process.env.COMPANY_EMAIL || ''
  },
  whatsapp: {
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    businessName: process.env.WHATSAPP_BUSINESS_NAME || 'SIGB',
    defaultCountryCode: process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '225',
    language: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'fr',
    welcomeTemplate: process.env.WHATSAPP_WELCOME_TEMPLATE || '',
    demandTemplate: process.env.WHATSAPP_DEMAND_TEMPLATE || '',
    contractSignatureTemplate: process.env.WHATSAPP_CONTRACT_SIGNATURE_TEMPLATE || '',
    directorSignatureTemplate: process.env.WHATSAPP_DIRECTOR_SIGNATURE_TEMPLATE || ''
  }
};





