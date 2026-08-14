import { Router } from 'express';
import { getTenants, postTenant } from './tenant.controller.js';
const router = Router();
router.get('/', getTenants);
router.post('/', postTenant);
export default router;
