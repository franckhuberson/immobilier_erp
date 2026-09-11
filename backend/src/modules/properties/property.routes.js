import { Router } from 'express';
import { 
  getProperties, 
  getPropertyById,          // ✅ AJOUT
  patchCompositionAvailability, 
  patchPropertyState, 
  postProperty,
  deleteProperty            // ✅ AJOUT
} from './property.controller.js';
import { propertyPhotosUpload } from '../../middlewares/upload.js';

const router = Router();

// ✅ Liste tous les biens
router.get('/', getProperties);

// ✅ Récupère un bien par son ID
router.get('/:id', getPropertyById);

// ✅ Crée un nouveau bien avec photos
router.post('/', propertyPhotosUpload.array('photos', 12), postProperty);

// ✅ Met à jour le statut d'un bien
router.patch('/:id/state', patchPropertyState);

// ✅ Met à jour la disponibilité d'une composition
router.patch('/compositions/:compositionId/availability', patchCompositionAvailability);

// ✅ Supprime un bien
router.delete('/:id', deleteProperty);

export default router;