import prisma from '../../config/database.js';

/**
 * Sauvegarde un document dans la base de données
 */
export async function saveDocument(data) {
  const document = await prisma.documents.create({
    data: {
      contract_id: data.contract_id,
      document_url: data.document_url || null,
      document_type: data.document_type || 'contrat',
      file_name: data.file_name,
      file_size: data.file_size || null,
      mime_type: data.mime_type || 'application/pdf',
      uploaded_by: data.uploaded_by,
      is_signed: data.is_signed || false,
      signed_at: data.signed_at || null
    }
  });
  return document;
}

/**
 * Met à jour un document
 */
export async function updateDocument(id, data) {
  const document = await prisma.documents.update({
    where: { id },
    data: {
      document_url: data.document_url,
      is_signed: data.is_signed,
      signed_at: data.signed_at
    }
  });
  return document;
}

/**
 * Récupère un document par son ID
 */
export async function getDocument(id) {
  const document = await prisma.documents.findUnique({
    where: { id },
    include: {
      contract: true
    }
  });
  return document;
}

/**
 * Récupère tous les documents d'un contrat
 */
export async function getDocumentsByContract(contractId) {
  const documents = await prisma.documents.findMany({
    where: { contract_id: contractId },
    orderBy: { uploaded_at: 'desc' }
  });
  return documents;
}

/**
 * Récupère tous les documents
 */
export async function listDocuments() {
  const documents = await prisma.documents.findMany({
    orderBy: { uploaded_at: 'desc' },
    include: {
      contract: {
        select: {
          reference: true,
          contract_type: true
        }
      }
    }
  });
  return documents;
}

/**
 * Supprime un document
 */
export async function deleteDocument(id) {
  const document = await prisma.documents.delete({
    where: { id }
  });
  return document;
}





