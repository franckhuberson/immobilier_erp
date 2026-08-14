import { Router } from 'express';
import { getPayments, postPayment } from './payment.controller.js';
import { requireRole } from '../../middlewares/auth.js';
const router = Router();
router.get('/', getPayments);
router.post('/', requireRole('DIRECTION', 'COMPTABLE'), postPayment);
export default router;
