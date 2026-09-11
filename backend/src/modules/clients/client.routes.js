import { Router } from 'express';
import { 
  getClients, 
  getClientById, 
  postClient, 
  postClientPropertyLink,
  putClient,      // ✅ AJOUT : Import de la fonction de mise à jour
  deleteClient    // ✅ AJOUT : Import de la fonction de suppression
} from './client.controller.js';
import { identityUpload } from '../../middlewares/upload.js';

const router = Router();

// ✅ Route GET : Liste tous les clients
router.get('/', getClients);

// ✅ Route GET : Récupère un client par son ID
router.get('/:id', getClientById);

// ✅ Route POST : Crée un nouveau client avec upload de fichiers
router.post('/', identityUpload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'documentFront', maxCount: 1 },
  { name: 'documentBack', maxCount: 1 }
]), postClient);

// ✅ Route POST : Lie un client à un bien immobilier
router.post('/:clientId/properties', postClientPropertyLink);

// ✅ Route PUT : Met à jour un client existant
router.put('/:id', identityUpload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'documentFront', maxCount: 1 },
  { name: 'documentBack', maxCount: 1 }
]), putClient);

// ✅ Route DELETE : Supprime un client
router.delete('/:id', deleteClient);

export default router;