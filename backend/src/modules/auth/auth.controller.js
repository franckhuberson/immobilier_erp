import { successResponse } from '../../utils/response.js';
import { authenticate, changeCurrentUserPassword, getCurrentUser } from './auth.service.js';
import { updateAvatar } from '../users/user.service.js';
import { z } from 'zod';

export async function login(req, res, next) {
  try {
    return successResponse(res, await authenticate(req.body.email, req.body.password));
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res, next) {
  try { return successResponse(res, await getCurrentUser(req.user.userId)); } catch (error) { next(error); }
}

export async function updateMyAvatar(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'Photo requise' });
    await updateAvatar(req.user.userId, `/uploads/avatars/${req.file.filename}`);
    return successResponse(res, await getCurrentUser(req.user.userId));
  } catch (error) { next(error); }
}

export async function updateMyPassword(req, res, next) {
  try {
    const result = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(128) }).safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, error: 'Le nouveau mot de passe doit contenir au moins 8 caractères' });
    await changeCurrentUserPassword(req.user.userId, result.data.currentPassword, result.data.newPassword);
    return successResponse(res, { message: 'Mot de passe modifié' });
  } catch (error) { next(error); }
}





