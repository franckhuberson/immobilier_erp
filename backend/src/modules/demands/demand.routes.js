import { Router } from 'express';
import { getDemands, patchDemandStatus, postDemand } from './demand.controller.js';

const router = Router();
router.get('/', getDemands);
router.post('/', postDemand);
router.patch('/:id/status', patchDemandStatus);
export default router;





