import express from 'express';
import {
  getAllContracts,
  getContractById,
  createContract,
  updateContract,
  deleteContract,
  generateContractPDF,
  downloadContractPDF,
  previewContractPDF,
  sendForSignature,
  checkSignatureStatus,
  getContractStats
} from './contract.controller.js';

const router = express.Router();

// GET /api/contracts - Récupérer tous les contrats
router.get('/', getAllContracts);

// GET /api/contracts/stats - Statistiques des contrats
router.get('/stats', getContractStats);

// GET /api/contracts/:id - Récupérer un contrat
router.get('/:id', getContractById);

// POST /api/contracts - Créer un contrat
router.post('/', createContract);

// PUT /api/contracts/:id - Mettre à jour un contrat
router.put('/:id', updateContract);

// DELETE /api/contracts/:id - Supprimer un contrat
router.delete('/:id', deleteContract);

// POST /api/contracts/:id/generate - Générer le PDF du contrat
router.post('/:id/generate', generateContractPDF);

// GET /api/contracts/:id/download - Télécharger le PDF
router.get('/:id/download', downloadContractPDF);

// GET /api/contracts/:id/preview - Aperçu du PDF dans le navigateur
router.get('/:id/preview', previewContractPDF);

// POST /api/contracts/:id/sign - Envoyer en signature
router.post('/:id/sign', sendForSignature);

// GET /api/contracts/:id/sign/status - Vérifier le statut de signature
router.get('/:id/sign/status', checkSignatureStatus);

export default router;