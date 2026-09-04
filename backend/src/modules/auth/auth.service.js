import { signToken } from '../../utils/jwt.js';
import prisma from '../../config/database.js';  // ← Changement ici
import { comparePassword, hashPassword } from '../../utils/bcrypt.js';

export function createSession(user) {
  return {
    user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, role: user.role, avatarUrl: user.avatar_url || null },
    token: signToken({ userId: user.id, role: user.role })
  };
}

export async function getCurrentUser(id) {
  const user = await prisma.users.findUnique({ where: { id }, select: { id: true, email: true, first_name: true, last_name: true, phone: true, role: true, avatar_url: true, is_active: true } });
  if (!user || user.is_active === false) {
    const error = new Error('Utilisateur introuvable ou desactive');
    error.statusCode = 401;
    throw error;
  }
  return { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, phone: user.phone, role: user.role, avatarUrl: user.avatar_url || null };
}

export async function authenticate(email, password) {
  const user = await prisma.users.findUnique({ where: { email } });
  if (!user || user.is_active === false || !(await comparePassword(password, user.password_hash))) {
    const error = new Error('Email ou mot de passe incorrect');
    error.statusCode = 401;
    throw error;
  }
  return createSession(user);
}

export async function changeCurrentUserPassword(id, currentPassword, newPassword) {
  const user = await prisma.users.findUnique({ where: { id }, select: { password_hash: true, is_active: true } });
  if (!user || user.is_active === false || !(await comparePassword(currentPassword, user.password_hash))) {
    const error = new Error('Le mot de passe actuel est incorrect');
    error.statusCode = 400;
    throw error;
  }
  await prisma.users.update({ where: { id }, data: { password_hash: await hashPassword(newPassword) } });
}



