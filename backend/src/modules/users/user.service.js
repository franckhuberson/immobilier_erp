import { database } from '../../config/database.js';
import { hashPassword } from '../../utils/bcrypt.js';
import { uppercaseName } from '../../utils/text.js';

export const DEFAULT_USER_PASSWORD = 'password';

export function listUsers() {
  return database.users.findMany({ select: { id: true, email: true, first_name: true, last_name: true, phone: true, role: true, is_active: true, avatar_url: true }, orderBy: { created_at: 'desc' } });
}

export async function createUser(payload) {
  return database.users.create({
    data: {
      email: payload.email,
      password_hash: await hashPassword(DEFAULT_USER_PASSWORD),
      first_name: uppercaseName(payload.firstName),
      last_name: uppercaseName(payload.lastName),
      phone: payload.phone,
      role: payload.role,
      preferred_channel: payload.preferredChannel || 'whatsapp',
      avatar_url: payload.avatarUrl
    },
    select: { id: true, email: true, first_name: true, last_name: true, phone: true, role: true, is_active: true, avatar_url: true }
  });
}

export async function resetUserPassword(id) {
  return database.users.update({
    where: { id },
    data: { password_hash: await hashPassword(DEFAULT_USER_PASSWORD) },
    select: { id: true, email: true, first_name: true, last_name: true }
  });
}

export function deleteUser(id) {
  return database.users.delete({ where: { id }, select: { id: true, email: true } });
}

export function getUserById(id) {
  return database.users.findUnique({ where: { id }, select: { id: true, email: true, first_name: true, last_name: true, phone: true, role: true, avatar_url: true, is_active: true } });
}

export function updateAvatar(id, avatarUrl) {
  return database.users.update({ where: { id }, data: { avatar_url: avatarUrl }, select: { id: true, email: true, first_name: true, last_name: true, role: true, avatar_url: true } });
}
