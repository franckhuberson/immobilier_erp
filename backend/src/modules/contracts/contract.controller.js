import contractService from './contract.service.js';
import { successResponse, errorResponse } from '../../utils/response.js';
import { generatePDF } from '../../utils/pdfGenerator.js';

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

/**
 * ✅ Télécharge le contrat en PDF avec signatures
 * 
 * Distingue correctement :
 * - Signature du CLIENT (blocs "LE BAILLEUR", "LE PRENEUR", "LE MANDANT", etc.)
 * - Signature du DIRECTEUR (blocs "LE MANDATAIRE", "SIGB", etc.)
 */
export async function downloadContract(req, res) {
  try {
    console.log('📥 [downloadContract] Génération PDF pour contrat:', req.params.id);

    const contract = await contractService.getContractWithRelations(req.params.id);
    const { contractText, fileName } = await contractService.generateContract(req.params.id);

    // ✅ Récupérer le document signé en BDD (s'il existe)
    const signedDocument = (contract.documents || []).find(
      (document) => document.is_signed || document.client_signature || document.director_signature
    );

    let signatureImage = null;

    // ✅ PRIORITÉ 1 : Signatures déjà enregistrées en BDD
    if (signedDocument) {
      signatureImage = {
        client: signedDocument.client_signature || null,
        director: signedDocument.director_signature || null
      };
      console.log('🖊️ [downloadContract] Signatures depuis BDD:', {
        client: signatureImage.client ? '✅' : '❌',
        director: signatureImage.director ? '✅' : '❌'
      });
    }
    // ✅ PRIORITÉ 2 : Signature envoyée dans le body
    else if (req.body?.signatureImage) {
      const sig = req.body.signatureImage;

      // Cas 1 : objet { client, director }
      if (typeof sig === 'object' && !Array.isArray(sig)) {
        signatureImage = {
          client: sig.client || null,
          director: sig.director || null
        };
      }
      // Cas 2 : string unique = signature du client UNIQUEMENT
      else if (typeof sig === 'string') {
        signatureImage = {
          client: sig,
          director: null  // ✅ Le directeur n'a PAS signé
        };
      }

      console.log('🖊️ [downloadContract] Signatures depuis body:', {
        client: signatureImage?.client ? '✅' : '❌',
        director: signatureImage?.director ? '✅' : '❌'
      });
    } else {
      console.log('🖊️ [downloadContract] Aucune signature fournie');
    }

    const pdfBuffer = await generatePDF(contractText, fileName, signatureImage);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('[downloadContract] Error:', error);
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