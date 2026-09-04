import { Router } from 'express';
import { getNotifications, postEmail } from './notification.controller.js';
import { requireRole } from '../../middlewares/auth.js';
const router = Router();
router.get('/', getNotifications);
router.post('/email', requireRole('DIRECTION', 'COMPTABLE', 'GESTIONNAIRE'), postEmail);
export default router;





