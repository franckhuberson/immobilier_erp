import { z } from 'zod';
import { successResponse } from '../../utils/response.js';
import { createDemand, listDemands } from './demand.service.js';

const demandSchema = z.object({
  clientId: z.string().uuid().optional(),
  demandType: z.enum(['versement_loyer', 'location_studio', 'location_chambre_salon', 'achat_terrain', 'achat_villa', 'autre']),
  description: z.string().trim().min(3).max(1000),
  amount: z.coerce.number().nonnegative().optional()
});

export async function getDemands(_req, res, next) {
  try { return successResponse(res, await listDemands()); } catch (error) { next(error); }
}

export async function postDemand(req, res, next) {
  try {
    const result = demandSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, error: 'Données de demande invalides', details: result.error.flatten().fieldErrors });
    return successResponse(res, await createDemand({ ...result.data, createdBy: req.user.userId }), 201);
  } catch (error) { next(error); }
}

export async function patchDemandStatus(req, res, next) {
  try {
    const result = z.object({ status: z.enum(['traite', 'non_traite', 'annulee']) }).safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, error: 'Statut de demande invalide' });
    const { database } = await import('../../config/database.js');
    return successResponse(res, await prisma.demands.update({ where: { id: req.params.id }, data: { status: result.data.status } }));
  } catch (error) { next(error); }
}







