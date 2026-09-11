import { successResponse, errorResponse } from '../../utils/response.js';
import { createOwner, listOwners, getOwnerWithRelations, updateOwner, deleteOwner as deleteOwnerService } from './owner.service.js';
import { z } from 'zod';
import { notifyWelcome } from '../notifications/notification.service.js';

const ownerIdentitySchema = z.object({
	fullName: z.string().trim().min(1),
	phone: z.string().trim().min(1),
	documentType: z.enum(['cni', 'passport', 'permis']),
	documentNumber: z.string().trim().min(1).max(50)
});

// ✅ Récupérer tous les propriétaires
export async function getOwners(_req, res, next) {
	try { 
		return successResponse(res, await listOwners()); 
	} catch (error) { 
		next(error); 
	}
}

// ✅ Récupérer un propriétaire par son ID avec ses relations
export async function getOwnerById(req, res, next) {
	try {
		const { id } = req.params;
		console.log("🔍 [getOwnerById] ID reçu:", id);
		
		const owner = await getOwnerWithRelations(id);
		return successResponse(res, owner);
	} catch (error) {
		console.error("❌ [getOwnerById] ERREUR:", error);
		return errorResponse(res, error.message || 'Propriétaire non trouvé', 404);
	}
}

// ✅ Créer un propriétaire
export async function postOwner(req, res, next) {
	try {
		const files = req.files || {};
		const result = ownerIdentitySchema.safeParse(req.body);
		
		if (!result.success || !files.documentFront?.[0] || !files.documentBack?.[0]) {
			return res.status(400).json({ 
				success: false, 
				error: 'Type, numéro, recto et verso de la pièce sont obligatoires' 
			});
		}
		
		const payload = {
			...req.body,
			documentNumber: result.data.documentNumber,
			photoUrl: files.photo?.[0] ? `/uploads/contacts/${files.photo[0].filename}` : undefined,
			documentType: result.data.documentType,
			frontUrl: `/uploads/contacts/${files.documentFront[0].filename}`,
			backUrl: `/uploads/contacts/${files.documentBack[0].filename}`
		};
		
		const owner = await createOwner(payload);
		const notificationResults = await notifyWelcome(owner);
		return successResponse(res, { ...owner, notificationResults }, 201);
	} catch (error) { 
		next(error); 
	}
}

// ✅ Mettre à jour un propriétaire
export async function putOwner(req, res, next) {
	try {
		const { id } = req.params;
		const files = req.files || {};
		
		const payload = {
			...req.body,
			photoUrl: files.photo?.[0] ? `/uploads/contacts/${files.photo[0].filename}` : undefined,
			frontUrl: files.documentFront?.[0] ? `/uploads/contacts/${files.documentFront[0].filename}` : undefined,
			backUrl: files.documentBack?.[0] ? `/uploads/contacts/${files.documentBack[0].filename}` : undefined
		};
		
		const owner = await updateOwner(id, payload);
		return successResponse(res, owner);
	} catch (error) {
		console.error("❌ [putOwner] ERREUR:", error);
		return errorResponse(res, error.message || 'Erreur lors de la mise à jour', 400);
	}
}

// ✅ Supprimer un propriétaire
export async function deleteOwner(req, res, next) {
	try {
		const { id } = req.params;
		await deleteOwnerService(id);
		return successResponse(res, { message: 'Propriétaire supprimé avec succès' });
	} catch (error) {
		console.error("❌ [deleteOwner] ERREUR:", error);
		return errorResponse(res, error.message || 'Erreur lors de la suppression', 400);
	}
}