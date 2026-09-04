import { Router } from 'express';
import { getMe, login, updateMyAvatar, updateMyPassword } from './auth.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { authLimiter } from '../../middlewares/security.js';
import { validateBody } from '../../middlewares/validation.js';
import { z } from 'zod';
import { avatarUpload } from '../../middlewares/upload.js';

const router = Router();
router.post('/login', authLimiter, validateBody(z.object({ email: z.string().email().max(255), password: z.string().min(8).max(128) })), login);
router.get('/me', requireAuth, getMe);
router.post('/me/avatar', requireAuth, avatarUpload.single('avatar'), updateMyAvatar);
router.patch('/me/password', requireAuth, updateMyPassword);
export default router;





