import { successResponse } from '../../utils/response.js';
import { authenticate } from './auth.service.js';
import { getCurrentUser } from './auth.service.js';
import { updateAvatar } from '../users/user.service.js';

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
    return successResponse(res, await updateAvatar(req.user.userId, `/uploads/avatars/${req.file.filename}`));
  } catch (error) { next(error); }
}
