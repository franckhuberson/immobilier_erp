import { Router } from 'express';
import { getPayroll } from './payroll.controller.js';
const router = Router();
router.get('/', getPayroll);
export default router;





