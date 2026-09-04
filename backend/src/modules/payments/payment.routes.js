import { Router } from 'express';
import { 
  getPayments,
  createManualPayment,
  createRentPayment,
  createOwnerReversal,
  createVisitPayment,
  getPaymentStats
} from './payment.controller.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';  // ✅ utiliser requireAuth au lieu de protect

const router = Router();

// Routes de paiement
router.get('/', requireAuth, requireRole('direction', 'comptable'), getPayments);
router.get('/stats', requireAuth, requireRole('direction', 'comptable'), getPaymentStats);
router.post('/manual', requireAuth, requireRole('direction', 'comptable'), createManualPayment);
router.post('/rent', requireAuth, requireRole('direction', 'comptable'), createRentPayment);
router.post('/owner-reversal', requireAuth, requireRole('direction', 'comptable'), createOwnerReversal);
router.post('/visit', requireAuth, requireRole('direction', 'comptable', 'agent'), createVisitPayment);

export default router;