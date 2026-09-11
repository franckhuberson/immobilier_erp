import express from 'express';
import {
  getAllContracts,
  getContractById,
  createContract,
  updateContract,
  deleteContract,
  downloadContract,
  previewContract,
  getContractStats
} from './contract.controller.js';

const router = express.Router();

router.get('/', getAllContracts);
router.get('/stats', getContractStats);
router.get('/:id/download', downloadContract);
router.post('/:id/download', downloadContract);
router.get('/:id/preview', previewContract);
router.get('/:id', getContractById);
router.post('/', createContract);
router.put('/:id', updateContract);
router.delete('/:id', deleteContract);

export default router;
