import { successResponse } from '../../utils/response.js';
import { createOwner, listOwners } from './owner.service.js';
import { z } from 'zod';

const ownerIdentitySchema = z.object({
	fullName: z.string().trim().min(1),
	phone: z.string().trim().min(1),
	documentType: z.enum(['cni', 'passport', 'permis']),
	documentNumber: z.string().trim().min(1).max(50)
});

export async function getOwners(_req, res, next) {
	try { return successResponse(res, await listOwners()); } catch (error) { next(error); }
}

export async function postOwner(req, res, next) {
	try {
		const files = req.files || {};
		const result = ownerIdentitySchema.safeParse(req.body);
		if (!result.success || !files.documentFront?.[0] || !files.documentBack?.[0]) return res.status(400).json({ success: false, error: 'Type, numéro, recto et verso de la pièce sont obligatoires' });
		return successResponse(res, await createOwner({ ...req.body, documentNumber: result.data.documentNumber, photoUrl: files.photo?.[0] ? `/uploads/contacts/${files.photo[0].filename}` : undefined, documentType: result.data.documentType, frontUrl: `/uploads/contacts/${files.documentFront[0].filename}`, backUrl: `/uploads/contacts/${files.documentBack[0].filename}` }), 201);
	} catch (error) { next(error); }
}
