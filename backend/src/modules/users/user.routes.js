import { Router } from 'express';
import { getUsers, postUser } from './user.controller.js';
import { avatarUpload } from '../../middlewares/upload.js';

const router = Router();
router.get('/', getUsers);
router.post('/', avatarUpload.single('avatar'), postUser);
export default router;
