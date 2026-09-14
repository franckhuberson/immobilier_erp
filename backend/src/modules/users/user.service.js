import prisma from '../../config/database.js';
import { hashPassword } from '../../utils/bcrypt.js';
import { uppercaseName } from '../../utils/text.js';

// ✅ CORRECTION : Mot de passe par défaut aligné avec la politique de sécurité
export const DEFAULT_USER_PASSWORD = 'Admin123!';

/**
 * ✅ Liste tous les utilisateurs
 * Retourne uniquement les champs sécurisés (pas de password_hash)
 */
export function listUsers() {
  return prisma.users.findMany({ 
    select: { 
      id: true, 
      email: true, 
      first_name: true, 
      last_name: true, 
      phone: true, 
      role: true, 
      is_active: true, 
      avatar_url: true,
      created_at: true,
      last_login: true
    }, 
    orderBy: { created_at: 'desc' } 
  });
}

/**
 * ✅ Crée un nouvel utilisateur
 * Le mot de passe par défaut est utilisé automatiquement
 */
export async function createUser(payload) {
  console.log('👤 [createUser] Création pour:', payload.email);
  
  // ✅ Vérifier si l'email existe déjà (sécurité supplémentaire)
  const existing = await prisma.users.findUnique({ 
    where: { email: payload.email.toLowerCase().trim() } 
  });
  
  if (existing) {
    throw Object.assign(
      new Error('Cette adresse e-mail est déjà utilisée'), 
      { code: 'P2002' }
    );
  }
  
  const user = await prisma.users.create({
    data: {
      email: payload.email.toLowerCase().trim(),
      password_hash: await hashPassword(DEFAULT_USER_PASSWORD),
      first_name: uppercaseName(payload.firstName),
      last_name: uppercaseName(payload.lastName),
      phone: payload.phone || null,
      role: payload.role,
      preferred_channel: payload.preferredChannel || 'whatsapp',
      avatar_url: payload.avatarUrl || null,
      is_active: true
    },
    select: { 
      id: true, 
      email: true, 
      first_name: true, 
      last_name: true, 
      phone: true, 
      role: true, 
      is_active: true, 
      avatar_url: true,
      created_at: true
    }
  });
  
  console.log('✅ [createUser] Utilisateur créé:', user.email);
  return user;
}

/**
 * ✅ Réinitialise le mot de passe d'un utilisateur
 * Utilise le mot de passe par défaut défini ci-dessus
 */
export async function resetUserPassword(id) {
  console.log('🔑 [resetUserPassword] Réinitialisation pour ID:', id);
  
  const user = await prisma.users.update({
    where: { id },
    data: { 
      password_hash: await hashPassword(DEFAULT_USER_PASSWORD),
      updated_at: new Date()
    },
    select: { 
      id: true, 
      email: true, 
      first_name: true, 
      last_name: true 
    }
  });
  
  console.log('✅ [resetUserPassword] Mot de passe réinitialisé pour:', user.email);
  return user;
}

/**
 * ✅ Supprime un utilisateur
 * Retourne les infos de base de l'utilisateur supprimé
 */
export function deleteUser(id) {
  console.log('🗑️ [deleteUser] Suppression ID:', id);
  
  return prisma.users.delete({ 
    where: { id }, 
    select: { 
      id: true, 
      email: true,
      first_name: true,
      last_name: true
    } 
  });
}

/**
 * ✅ Récupère un utilisateur par son ID
 */
export function getUserById(id) {
  return prisma.users.findUnique({ 
    where: { id }, 
    select: { 
      id: true, 
      email: true, 
      first_name: true, 
      last_name: true, 
      phone: true, 
      role: true, 
      avatar_url: true, 
      is_active: true,
      created_at: true,
      last_login: true
    } 
  });
}

/**
 * ✅ Met à jour l'avatar d'un utilisateur
 */
export function updateAvatar(id, avatarUrl) {
  return prisma.users.update({ 
    where: { id }, 
    data: { 
      avatar_url: avatarUrl,
      updated_at: new Date()
    }, 
    select: { 
      id: true, 
      email: true, 
      first_name: true, 
      last_name: true, 
      role: true, 
      avatar_url: true 
    } 
  });
}