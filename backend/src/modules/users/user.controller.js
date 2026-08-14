import { successResponse } from '../../utils/response.js';
import { createUser, listUsers } from './user.service.js';
import { z } from 'zod';

const userSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(20).optional(),
  role: z.enum(['direction', 'comptable', 'agent', 'secretaire']),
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
