import { successResponse, errorResponse } from '../../utils/response.js';
import { getAllContracts } from '../contracts/contract.service.js';
import * as documentService from './document.service.js';

// Récupérer tous les documents
export async function getDocuments(req, res, next) {
  try {
    const documents = await documentService.listDocuments();
    return successResponse(res, 'Documents récupérés avec succès', documents);
  } catch (error) {
    next(error);
  }
}

// Récupérer un document par son ID
export async function getDocumentById(req, res, next) {
  try {
    const { id } = req.params;
    const document = await documentService.getDocument(id);
    if (!document) {
      return errorResponse(res, 'Document non trouvé', 404);
    }
    return successResponse(res, 'Document récupéré avec succès', document);
  } catch (error) {
    next(error);
  }
}

// Récupérer les documents d'un contrat
export async function getDocumentsByContract(req, res, next) {
  try {
    const { contractId } = req.params;
    const documents = await documentService.getDocumentsByContract(contractId);
    return successResponse(res, 'Documents récupérés avec succès', documents);
  } catch (error) {
    next(error);
  }
}

// Supprimer un document
export async function deleteDocument(req, res, next) {
  try {
    const { id } = req.params;
    await documentService.deleteDocument(id);
    return successResponse(res, 'Document supprimé avec succès');
  } catch (error) {
    next(error);
  }
}

// Télécharger un document
export async function downloadDocument(req, res, next) {
  try {
    const { id } = req.params;
    const document = await documentService.getDocument(id);
    if (!document) {
      return errorResponse(res, 'Document non trouvé', 404);
    }
    
    // Récupérer le fichier
    const filePath = document.document_url;
    res.download(filePath);
  } catch (error) {
    next(error);
  }
}




