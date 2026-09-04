import { Router } from 'express';
import { getUsers, patchUserPassword, postUser, removeUser } from './user.controller.js';
import { avatarUpload } from '../../middlewares/upload.js';
import { requireRole } from '../../middlewares/auth.js';

const router = Router();
router.get('/', getUsers);
router.post('/', avatarUpload.single('avatar'), postUser);
router.patch('/:id/password', patchUserPassword);
router.delete('/:id', requireRole('administrateur', 'directeur', 'direction'), removeUser);
export default router;





