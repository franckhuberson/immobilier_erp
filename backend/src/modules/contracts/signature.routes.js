import express from 'express';
import { getSigningRequest, sendContractToClient, signContract } from './signature.controller.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';

const router = express.Router();

router.get('/:token', getSigningRequest);
router.post('/:token/sign', signContract);
router.post('/contracts/:id/send-client', requireAuth, requireRole('direction', 'gestionnaire', 'agent', 'comptable'), sendContractToClient);

export default router;
