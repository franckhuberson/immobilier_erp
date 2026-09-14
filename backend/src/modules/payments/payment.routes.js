import { Router } from 'express';
import { 
  getPayments,
  createManualPayment,
  createRentPayment,
  createOwnerReversal,
  createVisitPayment,
  getPaymentStats,
  getRentSchedules,
  runRentScheduleProcessing,
  getRentDashboardData,
  downloadPaymentReceipt
} from './payment.controller.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';  // ✅ utiliser requireAuth au lieu de protect

const router = Router();

// Routes de paiement
router.get('/', requireAuth, requireRole('direction', 'comptable'), getPayments);
router.get('/stats', requireAuth, requireRole('direction', 'comptable'), getPaymentStats);
router.get('/:id/receipt', requireAuth, requireRole('direction', 'comptable', 'gestionnaire'), downloadPaymentReceipt);
router.get('/rent-schedules', requireAuth, requireRole('direction', 'comptable', 'gestionnaire'), getRentSchedules);
router.get('/rent-dashboard', requireAuth, requireRole('direction', 'comptable', 'gestionnaire'), getRentDashboardData);
router.post('/rent-schedules/process', requireAuth, requireRole('direction', 'comptable'), runRentScheduleProcessing);
router.post('/manual', requireAuth, requireRole('direction', 'comptable'), createManualPayment);
router.post('/rent', requireAuth, requireRole('direction', 'comptable'), createRentPayment);
router.post('/owner-reversal', requireAuth, requireRole('direction', 'comptable'), createOwnerReversal);
router.post('/visit', requireAuth, requireRole('direction', 'comptable', 'agent'), createVisitPayment);

export default router;