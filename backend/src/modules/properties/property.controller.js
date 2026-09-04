import { successResponse } from '../../utils/response.js';
import { createProperty, listProperties, updateCompositionAvailability, updatePropertyState } from './property.service.js';
import { z } from 'zod';

const propertySchema = z.object({
	ownerId: z.string().uuid(),
	compositions: z.array(z.object({ type: z.enum(['studio', 'une_chambre_salon', 'deux_chambres_salon', 'trois_chambres_salon', 'quatre_chambres_salon', 'villa', 'terrain_nu', 'maison_entiere']), quantity: z.coerce.number().int().positive().max(100), unitAmount: z.coerce.number().positive().max(9999999999999) })).min(1),
	parentId: z.string().uuid().optional(),
	address: z.string().trim().min(1),
	city: z.string().trim().max(100).optional(),
	status: z.enum(['disponible', 'non_disponible']).optional(),
	objective: z.enum(['loue', 'en_vente', 'en_travaux']),
	mapsUrl: z.string().url().optional().or(z.literal('')),
	surface: z.coerce.number().positive().optional(),
	monthlyRent: z.coerce.number().nonnegative().optional(),
	salePrice: z.coerce.number().nonnegative().optional()
});

export async function getProperties(_req, res, next) {
	try { return successResponse(res, await listProperties()); } catch (error) { next(error); }
}

export async function postProperty(req, res, next) {
	try {
		const body = typeof req.body.compositions === 'string' ? { ...req.body, compositions: JSON.parse(req.body.compositions) } : req.body;
		const result = propertySchema.safeParse(body);
		if (!result.success) return res.status(400).json({ success: false, error: 'Type de bien ou données invalides', details: result.error.flatten().fieldErrors });
		return successResponse(res, await createProperty({ ...result.data, photos: (req.files || []).map((file) => `/uploads/properties/${file.filename}`), createdBy: req.user.userId }), 201);
	} catch (error) { next(error); }
}

export async function patchPropertyState(req, res, next) {
	try {
		const result = z.object({ status: z.enum(['disponible', 'non_disponible']), objective: z.enum(['loue', 'en_vente', 'en_travaux']).nullable().optional() }).safeParse(req.body);
		if (!result.success) return res.status(400).json({ success: false, error: 'Statut ou objectif de bien invalide' });
		return successResponse(res, await updatePropertyState(req.params.id, result.data));
	} catch (error) { next(error); }
}

export async function patchCompositionAvailability(req, res, next) {
	try {
		const result = z.object({ availableQuantity: z.coerce.number().int().min(0) }).safeParse(req.body);
		if (!result.success) return res.status(400).json({ success: false, error: 'Quantité disponible invalide' });
		return successResponse(res, await updateCompositionAvailability(req.params.compositionId, result.data.availableQuantity));
	} catch (error) { next(error); }
}





