import { Router } from 'express';
import { 
  getOwners, 
  getOwnerById, 
  postOwner, 
  putOwner, 
  deleteOwner 
} from './owner.controller.js';
import { identityUpload } from '../../middlewares/upload.js';

const router = Router();

// Routes pour les propriétaires
router.get('/', getOwners);                                           // ✅ Liste tous les propriétaires
router.get('/:id', getOwnerById);                                    // ✅ Détails d'un propriétaire
router.post('/', identityUpload.fields([                             // ✅ Créer un propriétaire
  { name: 'photo', maxCount: 1 }, 
  { name: 'documentFront', maxCount: 1 }, 
  { name: 'documentBack', maxCount: 1 }
]), postOwner);
router.put('/:id', identityUpload.fields([                           // ✅ Mettre à jour un propriétaire
  { name: 'photo', maxCount: 1 }, 
  { name: 'documentFront', maxCount: 1 }, 
  { name: 'documentBack', maxCount: 1 }
]), putOwner);
router.delete('/:id', deleteOwner);                                  // ✅ Supprimer un propriétaire

export default router;