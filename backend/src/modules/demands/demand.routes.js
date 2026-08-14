import { Router } from 'express';
import { getDemands, postDemand } from './demand.controller.js';

const router = Router();
router.get('/', getDemands);
router.post('/', postDemand);
export default router;
