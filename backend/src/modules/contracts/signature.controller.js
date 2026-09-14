import prisma from '../../config/database.js';
import { verifyToken, signToken } from '../../utils/jwt.js';
import { environment } from '../../config/environment.js';
import { generatePDF, savePDF } from '../../utils/pdfGenerator.js';
import { sendEmail, sendWhatsApp } from '../notifications/notification.service.js';
import contractService from './contract.service.js';
import { successResponse, errorResponse } from '../../utils/response.js';

function getPerson(contract) {
  return contract.contract_type === 'bail' ? contract.tenants : (contract.clients || contract.owners);
}

function personName(person) {
  return `${person?.first_name || ''} ${person?.last_name || ''}`.trim() || 'destinataire';
}

function decodeSignatureToken(token) {
  const payload = verifyToken(token);
  if (payload.purpose !== 'contract-signature' || !payload.contractId || !payload.documentId || !payload.role) {
    throw new Error('Lien de signature invalide');
  }
  return payload;
}

async function getSigningContext(token) {
  const payload = decodeSignatureToken(token);
  const document = await prisma.documents.findUnique({
    where: { id: payload.documentId },
    include: { contracts: { include: { tenants: true, clients: true, owners: true } } }
  });
  if (!document || document.contract_id !== payload.contractId) throw new Error('Document de signature introuvable');
  return { payload, document, contract: document.contracts };
}

export async function getSigningRequest(req, res) {
  try {
    const { payload, document, contract } = await getSigningContext(req.params.token);
    const { contractText } = await contractService.generateContract(contract.id);
    const expectedStage = payload.role === 'client' ? 'client_pending' : 'director_pending';
    if (document.signature_stage !== expectedStage) throw new Error('Cette étape de signature est déjà terminée ou indisponible');
    return successResponse(res, {
      role: payload.role,
      stage: document.signature_stage,
      reference: contract.reference,
      contractType: contract.contract_type,
      signerName: payload.role === 'client' ? personName(getPerson(contract)) : 'Direction SIGB',
      contractText
    });
  } catch (error) {
    return errorResponse(res, error.message || 'Lien de signature invalide', 400);
  }
}

export async function sendContractToClient(req, res) {
  try {
    const contract = await contractService.getContractWithRelations(req.params.id);
    const recipient = getPerson(contract);
    if (!recipient) throw new Error('Aucun destinataire n’est associé à ce contrat');
    if (!recipient.phone && !recipient.email) throw new Error('Le destinataire doit avoir un téléphone ou une adresse e-mail');

    const { contractText, fileName } = await contractService.generateContract(contract.id);
    const pdfBuffer = await generatePDF(contractText, fileName);
    const filePath = await savePDF(pdfBuffer, fileName, `contracts/${contract.id}`);
    const document = await prisma.documents.create({
      data: {
        contract_id: contract.id,
        document_url: filePath,
        document_type: 'contrat_original',
        file_name: fileName,
        mime_type: 'application/pdf',
        uploaded_by: req.user.userId,
        signature_stage: 'client_pending'
      }
    });
    const token = signToken({ purpose: 'contract-signature', role: 'client', contractId: contract.id, documentId: document.id });
    const link = `${environment.publicFrontendUrl}/contract-sign/${token}`;
    const message = `Bonjour ${personName(recipient)}, votre contrat ${contract.reference} est prêt. Merci de le consulter et de le signer électroniquement ici : ${link}`;
    const [whatsappResult, emailResult] = await Promise.allSettled([
      recipient.phone ? sendWhatsApp({ to: recipient.phone, body: message }) : Promise.resolve(null),
      recipient.email ? sendEmail({ to: recipient.email, subject: `Contrat ${contract.reference} à signer`, text: message, html: `<p>${message}</p>` }) : Promise.resolve(null)
    ]);
    await prisma.contracts.update({ where: { id: contract.id }, data: { status: 'pending_signature', document_url: filePath } });
    return successResponse(res, {
      documentId: document.id,
      stage: 'client_pending',
      signingLink: link,
      whatsappLink: whatsappResult.status === 'fulfilled' ? whatsappResult.value?.link : null,
      notifications: { whatsapp: whatsappResult.status, email: emailResult.status }
    }, 201);
  } catch (error) {
    console.error('[sendContractToClient] Error:', error.code || error.message);
    return errorResponse(res, error.message || 'Envoi du contrat au client impossible', 400);
  }
}

export async function signContract(req, res) {
  try {
    const signatureImage = req.body?.signatureImage;
    if (typeof signatureImage !== 'string' || !signatureImage.startsWith('data:image/')) throw new Error('Signature manuscrite requise');
    const { payload, document, contract } = await getSigningContext(req.params.token);
    const { contractText, fileName } = await contractService.generateContract(contract.id);

    if (payload.role === 'client') {
      if (document.signature_stage !== 'client_pending') throw new Error('Signature client déjà enregistrée');
      const director = await prisma.users.findFirst({ where: { role: { in: ['direction', 'directeur', 'administrateur'] }, is_active: true }, select: { id: true, email: true, phone: true } });
      const signedAt = new Date();
      const updated = await prisma.$transaction(async (transaction) => {
        const updatedDocument = await transaction.documents.update({
          where: { id: document.id },
          data: { client_signature: signatureImage, client_signed_at: signedAt, signature_stage: 'director_pending' }
        });
        await transaction.contracts.update({
          where: { id: contract.id },
          data: { status: 'pending_signature', updated_at: signedAt }
        });
        return updatedDocument;
      });
      const pdfBuffer = await generatePDF(contractText, fileName, { client: signatureImage });
      const filePath = await savePDF(pdfBuffer, fileName, `contracts/${contract.id}`);
      await prisma.documents.update({ where: { id: updated.id }, data: { document_url: filePath } });
      if (director) {
        const directorToken = signToken({ purpose: 'contract-signature', role: 'director', contractId: contract.id, documentId: document.id });
        const link = `${environment.publicFrontendUrl}/contract-sign/${directorToken}`;
        const message = `Le client a signé le contrat ${contract.reference}. Merci de vérifier et signer la version numérique ici : ${link}`;
        await Promise.allSettled([
          director.email ? sendEmail({ to: director.email, subject: `Contrat ${contract.reference} signé par le client`, text: message, html: `<p>${message}</p>`, recipientId: director.id }) : Promise.resolve(null),
          director.phone ? sendWhatsApp({ to: director.phone, body: message, recipientId: director.id }) : Promise.resolve(null)
        ]);
      }
      return successResponse(res, { stage: 'director_pending', message: 'Signature client enregistrée. Le contrat est transmis à la direction.' });
    }

    if (document.signature_stage !== 'director_pending' || !document.client_signature) throw new Error('Le contrat doit d’abord être signé par le client');
    const pdfBuffer = await generatePDF(contractText, fileName, { client: document.client_signature, director: signatureImage });
    const filePath = await savePDF(pdfBuffer, fileName, `contracts/${contract.id}`);
    const signedAt = new Date();
    await prisma.$transaction([
      prisma.documents.update({
        where: { id: document.id },
        data: { document_url: filePath, director_signature: signatureImage, director_signed_at: signedAt, signature_stage: 'completed', is_signed: true, signed_at: signedAt }
      }),
      prisma.contracts.update({
        where: { id: contract.id },
        data: { document_url: filePath, status: 'signed', signed_at: signedAt, updated_at: signedAt }
      })
    ]);
    return successResponse(res, { stage: 'completed', fileUrl: filePath, message: 'Le contrat est signé par le client et la direction.' });
  } catch (error) {
    return errorResponse(res, error.message || 'Signature impossible', 400);
  }
}
