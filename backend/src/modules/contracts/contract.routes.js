import express from 'express';
import {
  getAllContracts,
  getContractById,
  createContract,
  updateContract,
  deleteContract,
  getContractStats
} from './contract.controller.js';

const router = express.Router();

router.get('/', getAllContracts);
router.get('/stats', getContractStats);
router.get('/:id', getContractById);
router.post('/', createContract);
router.put('/:id', updateContract);
router.delete('/:id', deleteContract);

export default router;
