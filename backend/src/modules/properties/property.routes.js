import { Router } from 'express';
import { getProperties, patchCompositionAvailability, patchPropertyState, postProperty } from './property.controller.js';
import { propertyPhotosUpload } from '../../middlewares/upload.js';
const router = Router();
router.get('/', getProperties);
router.post('/', propertyPhotosUpload.array('photos', 12), postProperty);
router.patch('/:id/state', patchPropertyState);
router.patch('/compositions/:compositionId/availability', patchCompositionAvailability);
export default router;





