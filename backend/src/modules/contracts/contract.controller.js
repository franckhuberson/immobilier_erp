import contractService from './contract.service.js';
import { successResponse, errorResponse } from '../../utils/response.js';

export async function getAllContracts(req, res) {
  try {
    console.log("🔍 [getAllContracts] Appel reçu");
    const result = await contractService.getAllContracts();
    console.log("✅ [getAllContracts] Contrats trouvés:", result?.data?.length || 0);
    return successResponse(res, result.data || [], 200);
  } catch (error) {
    console.error("❌ [getAllContracts] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la récupération des contrats', 500);
  }
}

export async function getContractById(req, res) {
  try {
    const { id } = req.params;
    const contract = await contractService.getContractWithRelations(id);
    return successResponse(res, contract, 200);
  } catch (error) {
    return errorResponse(res, error.message || 'Contrat non trouvé', 404);
  }
}

export async function createContract(req, res) {
  try {
    const contractData = req.body;
    contractData.created_by = req.user?.id || null;
    const contract = await contractService.createContract(contractData);
    return successResponse(res, contract, 201);
  } catch (error) {
    console.error("❌ [createContract] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la création', 400);
  }
}

export async function updateContract(req, res) {
  try {
    const { id } = req.params;
    const contract = await contractService.updateContract(id, req.body);
    return successResponse(res, contract, 200);
  } catch (error) {
    console.error("❌ [updateContract] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la mise à jour', 400);
  }
}

export async function deleteContract(req, res) {
  try {
    const { id } = req.params;
    await contractService.deleteContract(id);
    return successResponse(res, { message: 'Contrat supprimé avec succès' }, 200);
  } catch (error) {
    console.error("❌ [deleteContract] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la suppression', 400);
  }
}

export async function getContractStats(req, res) {
  try {
    const stats = await contractService.getContractStats();
    return successResponse(res, stats, 200);
  } catch (error) {
    console.error("❌ [getContractStats] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la récupération des statistiques', 500);
  }
}
