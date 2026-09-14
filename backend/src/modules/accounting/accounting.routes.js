import { getAccounting, getLedger, getBalance, getResult, getJournal, closePeriod } from './accounting.controller.js';
import { Router } from 'express';
import { requireRole } from '../../middlewares/auth.js';
const router = Router();
router.get('/', requireRole('DIRECTION', 'COMPTABLE'), getAccounting);
router.get('/ledger', requireRole('DIRECTION', 'COMPTABLE'), getLedger);
router.get('/trial-balance', requireRole('DIRECTION', 'COMPTABLE'), getBalance);
router.get('/income-statement', requireRole('DIRECTION', 'COMPTABLE'), getResult);
router.get('/daily-journal', requireRole('DIRECTION', 'COMPTABLE'), getJournal);
router.post('/closures', requireRole('DIRECTION', 'COMPTABLE'), closePeriod);
export default router;





