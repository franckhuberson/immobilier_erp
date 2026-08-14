import { Router } from 'express';
import { getOwners, postOwner } from './owner.controller.js';
import { identityUpload } from '../../middlewares/upload.js';
const router = Router();
router.get('/', getOwners);
router.post('/', identityUpload.fields([{ name: 'photo', maxCount: 1 }, { name: 'documentFront', maxCount: 1 }, { name: 'documentBack', maxCount: 1 }]), postOwner);
export default router;
