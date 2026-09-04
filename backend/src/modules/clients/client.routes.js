import { Router } from 'express';
import { getClients, getClientById, postClient, postClientPropertyLink } from './client.controller.js';
import { identityUpload } from '../../middlewares/upload.js';

const router = Router();

router.get('/', getClients);
router.get('/:id', getClientById); // ✅ AJOUT
router.post('/', identityUpload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'documentFront', maxCount: 1 },
  { name: 'documentBack', maxCount: 1 }
]), postClient);
router.post('/:clientId/properties', postClientPropertyLink);

export default router;