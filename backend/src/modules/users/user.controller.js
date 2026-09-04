import { successResponse } from '../../utils/response.js';
import { createUser, deleteUser, listUsers, resetUserPassword } from './user.service.js';
import { z } from 'zod';

const userSchema = z.object({
  email: z.string().email().max(255),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(20).optional(),
  role: z.enum(['administrateur', 'directeur', 'direction', 'comptable', 'agent', 'secretaire']),
  preferredChannel: z.enum(['whatsapp', 'email']).optional()
});

export async function getUsers(_req, res, next) {
  try { return successResponse(res, await listUsers()); } catch (error) { next(error); }
}

export async function postUser(req, res, next) {
  try {
    const result = userSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, error: 'Donnees utilisateur invalides', details: result.error.flatten().fieldErrors });
    return successResponse(res, await createUser({ ...result.data, avatarUrl: req.file ? `/uploads/avatars/${req.file.filename}` : undefined }), 201);
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ success: false, error: 'Cette adresse e-mail existe deja' });
    next(error);
  }
}

export async function patchUserPassword(req, res, next) {
  try {
    return successResponse(res, await resetUserPassword(req.params.id));
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });
    next(error);
  }
}

export async function removeUser(req, res, next) {
  try {
    if (req.params.id === req.user.userId) return res.status(400).json({ success: false, error: 'Vous ne pouvez pas supprimer votre propre compte' });
    return successResponse(res, await deleteUser(req.params.id));
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });
    if (error.code === 'P2003') return res.status(409).json({ success: false, error: 'Cet utilisateur est lié à des opérations et ne peut pas être supprimé' });
    next(error);
  }
}





