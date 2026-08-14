import { successResponse } from '../../utils/response.js';
import { createContract, listContracts } from './contract.service.js';
import { z } from 'zod';

const contractSchema = z.object({
	reference: z.string().max(50).optional(),
	type: z.string().min(2).max(50),
	status: z.string().max(50).optional(),
	startDate: z.coerce.date().optional(),
	endDate: z.coerce.date().optional(),
	fileUrl: z.string().url().optional(),
	totalAmount: z.coerce.number().nonnegative().optional(),
	commissionAmount: z.coerce.number().nonnegative().optional(),
	agentCommission: z.coerce.number().nonnegative().optional(),
	propertyId: z.string().uuid().optional(),
	ownerId: z.string().uuid().optional(),
	tenantId: z.string().uuid().optional(),
	clientId: z.string().uuid().optional()
});

export async function getContracts(_req, res, next) {
	try { return successResponse(res, await listContracts()); } catch (error) { next(error); }
}

export async function postContract(req, res, next) {
	try {
		const result = contractSchema.safeParse(req.body);
		if (!result.success) return res.status(400).json({ success: false, error: 'Donnees de contrat invalides', details: result.error.flatten().fieldErrors });
		return successResponse(res, await createContract({ ...result.data, startDate: result.data.startDate || new Date() }), 201);
	} catch (error) { next(error); }
}
