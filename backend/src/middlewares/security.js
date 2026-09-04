import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, error: 'Trop de requetes, veuillez reessayer plus tard' }
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100, // ← Augmenté de 10 à 100 (ou mettez 1000 pour les tests)
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, error: 'Trop de tentatives de connexion, veuillez reessayer plus tard' }
});