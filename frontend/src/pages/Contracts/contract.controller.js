import contractService from './contract.service.js';
import documentService from '../documents/document.service.js';
import pdfGenerator from '../../utils/pdfGenerator.js';
import { successResponse, errorResponse } from '../../utils/response.js';

// ============================================================
// 1. CRUD DE BASE
// ============================================================

// Récupérer tous les contrats
export async function getAllContracts(req, res) {
  try {
    console.log("🔍 [getAllContracts] Appel reçu");
    
    const { page = 1, limit = 50, status, contract_type, owner_id, tenant_id, client_id, agent_id, property_id, search } = req.query;
    const filters = { status, contract_type, owner_id, tenant_id, client_id, agent_id, property_id, search };
    
    console.log("🔍 [getAllContracts] Filtres:", JSON.stringify(filters));
    
    const result = await contractService.getAllContracts(filters, parseInt(page), parseInt(limit));
    
    console.log("✅ [getAllContracts] Contrats trouvés:", result?.data?.length || 0);
    
    // ✅ Utiliser successResponse avec les bons paramètres
    return successResponse(res, result.data || [], 200);
  } catch (error) {
    console.error("❌ [getAllContracts] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la récupération des contrats', 500);
  }
}

// Récupérer un contrat par son ID
export async function getContractById(req, res) {
  try {
    const { id } = req.params;
    const contract = await contractService.getContractWithRelations(id);
    return successResponse(res, contract, 200);
  } catch (error) {
    console.error("❌ [getContractById] ERREUR:", error);
    return errorResponse(res, error.message || 'Contrat non trouvé', 404);
  }
}

// Créer un nouveau contrat
export async function createContract(req, res) {
  try {
    const contractData = req.body;
    contractData.created_by = req.user.id;
    
    if (req.user.role === 'agent' && !contractData.agent_id) {
      contractData.agent_id = req.user.id;
    }
    
    const contract = await contractService.createContract(contractData);
    return successResponse(res, contract, 201);
  } catch (error) {
    console.error("❌ [createContract] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la création du contrat', 400);
  }
}

// Mettre à jour un contrat
export async function updateContract(req, res) {
  try {
    const { id } = req.params;
    const contractData = req.body;
    const contract = await contractService.updateContract(id, contractData);
    return successResponse(res, contract, 200);
  } catch (error) {
    console.error("❌ [updateContract] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la mise à jour du contrat', 400);
  }
}

// Supprimer un contrat
export async function deleteContract(req, res) {
  try {
    const { id } = req.params;
    await contractService.deleteContract(id);
    return successResponse(res, { message: 'Contrat supprimé avec succès' }, 200);
  } catch (error) {
    console.error("❌ [deleteContract] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la suppression du contrat', 400);
  }
}

// ============================================================
// 2. GÉNÉRATION ET SIGNATURE
// ============================================================

// Générer le PDF d'un contrat
export async function generateContractPDF(req, res) {
  try {
    const { id } = req.params;
    
    const { contract, contractText, fileName } = await contractService.generateContract(id);
    const pdfBuffer = await pdfGenerator.generatePDF(contractText, fileName);
    
    const document = await documentService.saveDocument({
      contract_id: contract.id,
      document_type: 'contrat',
      file_name: fileName,
      mime_type: 'application/pdf',
      uploaded_by: req.user.id,
      is_signed: false
    });
    
    const filePath = await pdfGenerator.savePDF(pdfBuffer, fileName, `contracts/${contract.id}`);
    
    await documentService.updateDocument(document.id, { document_url: filePath });
    await contractService.updateContract(contract.id, { document_url: filePath, status: 'pending_signature' });
    
    return successResponse(res, {
      contractId: contract.id,
      documentId: document.id,
      fileUrl: filePath,
      status: 'pending_signature'
    }, 200);
  } catch (error) {
    console.error("❌ [generateContractPDF] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la génération du PDF', 500);
  }
}

// Télécharger le PDF d'un contrat
export async function downloadContractPDF(req, res) {
  try {
    const { id } = req.params;
    const contract = await contractService.getContractWithRelations(id);
    
    if (!contract.document_url) {
      const { contractText, fileName } = await contractService.generateContract(id);
      const pdfBuffer = await pdfGenerator.generatePDF(contractText, fileName);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.send(pdfBuffer);
    }
    
    res.download(contract.document_url);
  } catch (error) {
    console.error("❌ [downloadContractPDF] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors du téléchargement du PDF', 500);
  }
}

// Aperçu du PDF (dans le navigateur)
export async function previewContractPDF(req, res) {
  try {
    const { id } = req.params;
    const { contractText, fileName } = await contractService.generateContract(id);
    const pdfBuffer = await pdfGenerator.generatePDF(contractText, fileName);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error("❌ [previewContractPDF] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de l\'aperçu du PDF', 500);
  }
}

// Envoyer en signature électronique
export async function sendForSignature(req, res) {
  try {
    const { id } = req.params;
    const contract = await contractService.getContractWithRelations(id);
    
    if (!contract.document_url) {
      return errorResponse(res, 'Veuillez d\'abord générer le PDF du contrat', 400);
    }
    
    await contractService.updateContract(id, { status: 'pending_signature' });
    
    return successResponse(res, {
      contractId: contract.id,
      status: 'pending_signature',
      signatureUrl: `/signature/${contract.id}`
    }, 200);
  } catch (error) {
    console.error("❌ [sendForSignature] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de l\'envoi en signature', 500);
  }
}

// Vérifier le statut de signature
export async function checkSignatureStatus(req, res) {
  try {
    const { id } = req.params;
    const contract = await contractService.getContractWithRelations(id);
    
    return successResponse(res, {
      contractId: contract.id,
      status: contract.status,
      signedAt: contract.signed_at || null
    }, 200);
  } catch (error) {
    console.error("❌ [checkSignatureStatus] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la vérification du statut', 500);
  }
}

// ============================================================
// 3. STATISTIQUES
// ============================================================

export async function getContractStats(req, res) {
  try {
    const stats = await contractService.getContractStats();
    return successResponse(res, stats, 200);
  } catch (error) {
    console.error("❌ [getContractStats] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la récupération des statistiques', 500);
  }
}