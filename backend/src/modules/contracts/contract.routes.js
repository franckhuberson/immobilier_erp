import { Router } from 'express';
import { getContracts, postContract } from './contract.controller.js';
const router = Router();
router.get('/', getContracts);
router.post('/', postContract);
export default router;
