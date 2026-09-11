import { Router } from 'express';
import { 
  getTenants, 
  getTenantById, 
  postTenant, 
  putTenant, 
  deleteTenant,
  getTenantStats,
  patchTenantState
} from './tenant.controller.js';
import { identityUpload } from '../../middlewares/upload.js';

const router = Router();

router.get('/', getTenants);
router.get('/stats', getTenantStats);
router.get('/:id', getTenantById);
router.post('/', identityUpload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'documentFront', maxCount: 1 },
  { name: 'documentBack', maxCount: 1 }
]), postTenant);
router.put('/:id', identityUpload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'documentFront', maxCount: 1 },
  { name: 'documentBack', maxCount: 1 }
]), putTenant);
router.patch('/:id/state', patchTenantState);
router.delete('/:id', deleteTenant);

export default router;