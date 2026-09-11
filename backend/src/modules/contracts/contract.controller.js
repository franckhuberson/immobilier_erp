import contractService from './contract.service.js';
import { successResponse, errorResponse } from '../../utils/response.js';
import { generatePDF } from '../../utils/pdfGenerator.js';
import path from 'node:path';

export async function getAllContracts(req, res) {
  try {
    console.log("🔍 [getAllContracts] Appel reçu");
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 100);
    const result = await contractService.getAllContracts(req.query, page, limit);
    console.log("✅ [getAllContracts] Contrats trouvés:", result?.data?.length || 0);
    return successResponse(res, result.data || [], 200, { pagination: result.pagination });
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
    contractData.created_by = req.user?.userId || null;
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

export async function downloadContract(req, res) {
  try {
    const contract = await contractService.getContractWithRelations(req.params.id);
    if (contract.document_url) {
      const relativePath = contract.document_url.replace(/^\/?uploads[\\/]/, '');
      return res.sendFile(path.resolve('uploads', relativePath));
    }
    const { contractText, fileName } = await contractService.generateContract(req.params.id);
    const pdfBuffer = await generatePDF(contractText, fileName, req.body?.signatureImage || null);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(pdfBuffer);
  } catch (error) {
    return errorResponse(res, error.message || 'Impossible de générer le contrat', 400);
  }
}

export async function previewContract(req, res) {
  try {
    const { contractText, fileName } = await contractService.generateContract(req.params.id);
    const pdfBuffer = await generatePDF(contractText, fileName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    return res.send(pdfBuffer);
  } catch (error) {
    return errorResponse(res, error.message || 'Impossible de prévisualiser le contrat', 400);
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
