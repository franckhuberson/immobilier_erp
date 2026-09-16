import { successResponse } from '../../utils/response.js';
import { createUser, deleteUser, listUsers, resetUserPassword } from './user.service.js';
import { z } from 'zod';

const userSchema = z.object({
  email: z.string().email().max(255),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(20).nullable().optional(),
  role: z.enum(['administrateur', 'directeur', 'direction', 'comptable', 'agent', 'secretaire']),
  preferredChannel: z.enum(['whatsapp', 'email']).optional()
});

/**
 * ✅ Liste tous les utilisateurs
 * 🔒 Protégé par requireRole dans les routes
 */
export async function getUsers(_req, res, next) {
  try { 
    return successResponse(res, await listUsers()); 
  } catch (error) { 
    next(error); 
  }
}

/**
 * ✅ Crée un nouvel utilisateur
 * 🔒 Protégé par requireRole dans les routes
 * Mot de passe par défaut : Admin123!
 */
export async function postUser(req, res, next) {
  try {
    console.log('📥 [postUser] Données reçues:', req.body);
    console.log('📁 [postUser] Fichier avatar:', req.file ? req.file.filename : 'aucun');
    
    const result = userSchema.safeParse(req.body);
    
    if (!result.success) {
      console.error('❌ [postUser] Validation échouée:', result.error.flatten().fieldErrors);
      return res.status(400).json({ 
        success: false, 
        error: 'Données utilisateur invalides', 
        details: result.error.flatten().fieldErrors 
      });
    }
    
    const user = await createUser({ 
      ...result.data, 
      avatarUrl: req.file ? `/uploads/avatars/${req.file.filename}` : undefined 
    });
    
    console.log('✅ [postUser] Utilisateur créé:', user.email);
    return successResponse(res, user, 201);
  } catch (error) {
    console.error('❌ [postUser] Erreur:', error);
    
    if (error.code === 'P2002') {
      return res.status(409).json({ 
        success: false, 
        error: 'Cette adresse e-mail existe déjà' 
      });
    }
    
    next(error);
  }
}

/**
 * ✅ Réinitialise le mot de passe d'un utilisateur
 * 🔒 Protégé par requireRole dans les routes
 * Mot de passe par défaut : Admin123!
 */
export async function patchUserPassword(req, res, next) {
  try {
    console.log('🔑 [patchUserPassword] Réinitialisation pour:', req.params.id);
    
    const user = await resetUserPassword(req.params.id);
    
    console.log('✅ [patchUserPassword] Mot de passe réinitialisé pour:', user.email);
    return successResponse(res, user);
  } catch (error) {
    console.error('❌ [patchUserPassword] Erreur:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({ 
        success: false, 
        error: 'Utilisateur introuvable' 
      });
    }
    
    next(error);
  }
}

/**
 * ✅ Supprime un utilisateur
 * 🔒 Protégé par requireRole dans les routes
 * Empêche la suppression de son propre compte
 */
export async function removeUser(req, res, next) {
  try {
    console.log('🗑️ [removeUser] Suppression de:', req.params.id);
    
    // ✅ Empêcher la suppression de son propre compte
    if (req.params.id === req.user?.userId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Vous ne pouvez pas supprimer votre propre compte' 
      });
    }
    
    const user = await deleteUser(req.params.id);
    
    console.log('✅ [removeUser] Utilisateur supprimé:', user.email);
    return successResponse(res, user);
  } catch (error) {
    console.error('❌ [removeUser] Erreur:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({ 
        success: false, 
        error: 'Utilisateur introuvable' 
      });
    }
    
    if (error.code === 'P2003') {
      return res.status(409).json({ 
        success: false, 
        error: 'Cet utilisateur est lié à des opérations et ne peut pas être supprimé' 
      });
    }
    
    next(error);
  }
}