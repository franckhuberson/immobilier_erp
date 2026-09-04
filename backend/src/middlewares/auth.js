import { verifyToken } from '../utils/jwt.js';

export function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token) return res.status(401).json({ success: false, error: 'Authentification requise' });

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ success: false, error: 'Token invalide ou expire' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    const allowedRoles = roles.map((role) => role.toLowerCase());
    if (!req.user || !allowedRoles.includes(String(req.user.role).toLowerCase())) {
      return res.status(403).json({ success: false, error: 'Droits insuffisants' });
    }
    next();
  };
}





