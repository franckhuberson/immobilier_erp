import { verifyToken } from '../utils/jwt.js';

/**
 * ✅ Middleware d'authentification
 * Vérifie la présence et la validité du token JWT
 * Injecte les infos utilisateur dans `req.user`
 */
export function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') 
    ? authorization.slice(7).trim() 
    : '';
  
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      error: 'Authentification requise' 
    });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    console.log(`✅ [requireAuth] Utilisateur authentifié: ${decoded.userId} (${decoded.role})`);
    next();
  } catch (error) {
    console.error('❌ [requireAuth] Token invalide:', error.message);
    res.status(401).json({ 
      success: false, 
      error: 'Token invalide ou expiré' 
    });
  }
}

/**
 * ✅ Rôles avec accès universel (bypass de toutes les restrictions)
 * 
 * Les administrateurs et directeurs ont TOUJOURS accès à toutes les routes,
 * quelle que soit la liste de rôles fournie à requireRole.
 */
const SUPER_ADMIN_ROLES = ['administrateur', 'directeur'];

/**
 * ✅ Middleware de vérification de rôle
 * Accepte plusieurs rôles en varargs
 * 
 * Règles :
 *   - Les administrateurs et directeurs ont TOUJOURS accès (bypass)
 *   - Les autres rôles sont vérifiés selon la liste fournie
 * 
 * Utilisation :
 *   requireRole('administrateur', 'directeur')
 *   requireRole('direction', 'gestionnaire', 'agent')
 *   requireRole(...ALL_ROLES)
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    // ✅ 1. Vérifier que l'utilisateur est authentifié
    if (!req.user) {
      console.error('❌ [requireRole] Aucun utilisateur dans req.user');
      return res.status(401).json({ 
        success: false, 
        error: 'Authentification requise' 
      });
    }

    // ✅ 2. Normaliser le rôle de l'utilisateur
    const userRole = String(req.user.role || '').toLowerCase().trim();

    // ✅ 3. Normaliser les rôles autorisés (gère les tableaux passés en argument)
    const allowedRoles = roles
      .flat()
      .map((role) => String(role).toLowerCase().trim());

    console.log(`🔐 [requireRole] Vérification: user="${userRole}", allowed=[${allowedRoles.join(', ')}]`);

    // ✅ 4. BYPASS : Les administrateurs et directeurs ont TOUJOURS accès
    if (SUPER_ADMIN_ROLES.includes(userRole)) {
      console.log(`✅ [requireRole] BYPASS ADMIN pour "${userRole}"`);
      return next();
    }

    // ✅ 5. Vérification normale des rôles
    if (!allowedRoles.includes(userRole)) {
      console.warn(`⛔ [requireRole] ACCÈS REFUSÉ pour "${userRole}"`);
      return res.status(403).json({ 
        success: false, 
        error: 'Droits insuffisants' 
      });
    }

    console.log(`✅ [requireRole] ACCÈS AUTORISÉ pour "${userRole}"`);
    next();
  };
}

/**
 * ✅ Constantes de rôles (utilisables dans les fichiers de routes)
 */

// Rôles d'administration (accès complet)
export const ADMIN_ROLES = ['administrateur', 'directeur', 'direction'];

// Rôles avec accès gestion (intermédiaire)
export const MANAGEMENT_ROLES = ['administrateur', 'directeur', 'direction', 'gestionnaire'];

// Tous les rôles connus
export const ALL_ROLES = [
  'administrateur', 
  'directeur', 
  'direction', 
  'gestionnaire', 
  'comptable', 
  'agent', 
  'secretaire'
];