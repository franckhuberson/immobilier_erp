import { successResponse } from '../../utils/response.js';
import { createManualPayment, listPayments } from './payment.service.js';
import { z } from 'zod';

const paymentSchema = z.object({
	amount: z.coerce.number().positive().finite(),
	method: z.enum(['CASH', 'BANK_TRANSFER', 'CHECK', 'MOBILE_MONEY', 'especes', 'virement', 'cheque', 'mobile_money']),
	kind: z.string().max(50).optional(),
	paymentDate: z.coerce.date().optional(),
	reference: z.string().max(100).optional(),
	contractId: z.string().uuid().optional(),
	tenantId: z.string().uuid().optional(),
	propertyId: z.string().uuid().optional(),
	ownerId: z.string().uuid().optional()
});

export async function getPayments(_req, res, next) {
	try { return successResponse(res, await listPayments()); } catch (error) { next(error); }
}

export async function postPayment(req, res, next) {
	try {
		const result = paymentSchema.safeParse(req.body);
		if (!result.success) return res.status(400).json({ success: false, error: 'Donnees de paiement invalides', details: result.error.flatten().fieldErrors });
		return successResponse(res, await createManualPayment({ ...result.data, recordedBy: req.user.userId }), 201);
	} catch (error) { next(error); }
}
