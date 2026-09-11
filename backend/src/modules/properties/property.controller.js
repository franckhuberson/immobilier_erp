import { successResponse, errorResponse } from '../../utils/response.js';
import { createProperty, listProperties, updateCompositionAvailability, updatePropertyState, getPropertyById as getPropertyByIdService, deleteProperty as deletePropertyService } from './property.service.js';
import { z } from 'zod';
import prisma from '../../config/database.js';

// ✅ Schéma de validation CORRIGÉ
const propertySchema = z.object({
	ownerId: z.string().uuid(),
	compositions: z.array(z.object({ 
		type: z.string(),  // ✅ Accepte n'importe quel type de composition
		quantity: z.coerce.number().int().positive().max(100), 
		unitAmount: z.coerce.number().nonnegative().max(9999999999999).optional().default(0)  // ✅ Accepte 0
	})).min(1),
	propertyType: z.string().optional(),  // ✅ Accepte le type envoyé par le frontend
	parentId: z.string().uuid().optional().nullable(),
	address: z.string().trim().min(1),
	city: z.string().trim().optional().nullable(),
	status: z.enum(['disponible', 'non_disponible']).optional(),
	objective: z.enum(['loue', 'en_vente', 'en_travaux']),
	mapsUrl: z.string().optional().nullable(),
	surface: z.coerce.number().positive().optional().nullable(),
	monthlyRent: z.coerce.number().nonnegative().optional().nullable(),
	salePrice: z.coerce.number().nonnegative().optional().nullable(),
	ilot: z.string().optional().nullable(),
	lot: z.string().optional().nullable(),
	photos: z.array(z.string()).optional().default([])
});

export async function getProperties(_req, res, next) {
	try { 
		return successResponse(res, await listProperties()); 
	} catch (error) { 
		next(error); 
	}
}

export async function postProperty(req, res, next) {
	try {
		console.log('📥 [postProperty] Body brut:', JSON.stringify(req.body, null, 2));
		
		// ✅ Parser compositions si string JSON
		let body = req.body;
		if (typeof body.compositions === 'string') {
			try {
				body = { ...body, compositions: JSON.parse(body.compositions) };
			} catch (parseError) {
				return res.status(400).json({ 
					success: false, 
					error: 'compositions doit être un JSON valide' 
				});
			}
		}
		
		// ✅ Vérifier que compositions est un tableau
		if (!Array.isArray(body.compositions)) {
			return res.status(400).json({ 
				success: false, 
				error: 'compositions doit être un tableau' 
			});
		}
		
		const result = propertySchema.safeParse(body);
		if (!result.success) {
			console.error('❌ [postProperty] Validation échouée:', JSON.stringify(result.error.flatten().fieldErrors, null, 2));
			return res.status(400).json({ 
				success: false, 
				error: 'Données invalides', 
				details: result.error.flatten().fieldErrors 
			});
		}
		
		console.log('✅ [postProperty] Validation réussie');
		
		const property = await createProperty({ 
			...result.data, 
			photos: (req.files || []).map((file) => `/uploads/properties/${file.filename}`), 
			createdBy: req.user?.userId || null
		});
		
		return successResponse(res, property, 201);
	} catch (error) { 
		console.error('❌ [postProperty] Erreur:', error);
		next(error); 
	}
}

export async function patchPropertyState(req, res, next) {
	try {
		const result = z.object({ 
			status: z.enum(['disponible', 'non_disponible']), 
			objective: z.enum(['loue', 'en_vente', 'en_travaux']).nullable().optional() 
		}).safeParse(req.body);
		if (!result.success) {
			return res.status(400).json({ 
				success: false, 
				error: 'Statut ou objectif de bien invalide' 
			});
		}
		return successResponse(res, await updatePropertyState(req.params.id, result.data));
	} catch (error) { 
		next(error); 
	}
}

export async function patchCompositionAvailability(req, res, next) {
	try {
		const result = z.object({ 
			availableQuantity: z.coerce.number().int().min(0) 
		}).safeParse(req.body);
		if (!result.success) {
			return res.status(400).json({ 
				success: false, 
				error: 'Quantité disponible invalide' 
			});
		}
		return successResponse(res, await updateCompositionAvailability(req.params.compositionId, result.data.availableQuantity));
	} catch (error) { 
		next(error); 
	}
}

// ✅ Récupérer un bien par son ID
export async function getPropertyById(req, res, next) {
	try {
		const { id } = req.params;
		const property = await getPropertyByIdService(id);
		if (!property) {
			return errorResponse(res, 'Bien non trouvé', 404);
		}
		return successResponse(res, property);
	} catch (error) {
		next(error);
	}
}

// ✅ Supprimer un bien
export async function deleteProperty(req, res, next) {
	try {
		const { id } = req.params;
		console.log('🗑️ [deleteProperty] Suppression du bien:', id);
		
		const property = await prisma.properties.findUnique({
			where: { id },
			include: {
				contracts: true,
				property_units: true,
				payments: true
			}
		});
		
		if (!property) {
			return errorResponse(res, 'Bien non trouvé', 404);
		}
		
		if (property.contracts && property.contracts.length > 0) {
			return errorResponse(res, 'Impossible de supprimer : contrats associés', 400);
		}
		
		if (property.payments && property.payments.length > 0) {
			return errorResponse(res, 'Impossible de supprimer : paiements associés', 400);
		}
		
		if (property.property_units && property.property_units.length > 0) {
			await prisma.property_units.deleteMany({ where: { property_id: id } });
		}
		
		await prisma.properties.delete({ where: { id } });
		
		console.log('✅ [deleteProperty] Bien supprimé');
		return successResponse(res, { message: 'Bien supprimé avec succès' });
	} catch (error) {
		console.error('❌ [deleteProperty] Erreur:', error);
		next(error);
	}
}