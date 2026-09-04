import { Router } from 'express';
import { getAccounting } from './accounting.controller.js';
import { requireRole } from '../../middlewares/auth.js';
const router = Router();
router.get('/', requireRole('DIRECTION', 'COMPTABLE'), getAccounting);
export default router;





